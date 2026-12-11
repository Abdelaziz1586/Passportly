import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type { CookieOptions } from 'express';
import { isValidObjectId, Model, Types } from 'mongoose';
import { AccountStatus, ProviderType, Role } from '../../common/enums';
import type { AuthenticatedUser } from '../../common/interfaces/jwt-payload.interface';
import {
  UserSession,
  UserSessionDocument,
} from '../auth/schemas/user-session.schema';
import { ReferenceDataService } from '../reference-data/reference-data.service';
import { DeactivateAccountResponseDto } from './dto/deactivate-account-response.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import {
  ModeratorAssignmentSummaryDto,
  UserProfileResponseDto,
} from './dto/user-profile-response.dto';
import {
  ModeratorAssignment,
  ModeratorAssignmentDocument,
} from './schemas/moderator-assignment.schema';
import { User, UserDocument } from './schemas/user.schema';

export interface DeactivateAccountResult {
  response: DeactivateAccountResponseDto;
  cookieName: string;
  clearCookieOptions: CookieOptions;
}

type LeanUserProfile = {
  _id: Types.ObjectId | string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  bio?: string;
  nationality?: string;
  preferredCurrency: string;
  role: Role;
  status: AccountStatus;
  isEmailVerified: boolean;
  emailNotificationsEnabled?: boolean;
  mustChangePassword?: boolean;
  lastLoginAt?: Date;
  suspendedAt?: Date;
  suspendedReason?: string;
  deactivatedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
};

type LeanModeratorAssignment = {
  _id: Types.ObjectId | string;
  providerType: ProviderType;
  airline?: Types.ObjectId | string | null;
  hotel?: Types.ObjectId | string | null;
  assignedBy: Types.ObjectId | string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) readonly userModel: Model<UserDocument>,
    @InjectModel(ModeratorAssignment.name)
    readonly moderatorAssignmentModel: Model<ModeratorAssignmentDocument>,
    @InjectModel(UserSession.name)
    readonly sessionModel: Model<UserSessionDocument>,
    private readonly referenceDataService: ReferenceDataService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Fetches the authenticated user's full profile (excluding passwordHash and
   * sensitive security/token fields) plus active moderator assignment when applicable.
   */
  async getMyProfile(
    currentUser: AuthenticatedUser,
  ): Promise<UserProfileResponseDto> {
    if (!isValidObjectId(currentUser.userId)) {
      throw new UnauthorizedException('Invalid authenticated user');
    }

    const user = await this.findActiveProfileById(currentUser.userId);

    let moderatorAssignment: ModeratorAssignmentSummaryDto | null | undefined;
    if (
      user.role === Role.AIRLINE_MODERATOR ||
      user.role === Role.HOTEL_MODERATOR
    ) {
      const assignment = await this.moderatorAssignmentModel
        .findOne({ moderator: user._id, isActive: true })
        .lean<LeanModeratorAssignment | null>();

      moderatorAssignment = assignment
        ? this.toAssignmentSummary(assignment)
        : null;
    }

    return this.toProfileResponse(user, moderatorAssignment);
  }

  /**
   * Updates allowed profile fields for the authenticated user, validating
   * preferredCurrency against seeded Countries.csv and forbidding role/status edits.
   */
  async updateMyProfile(
    currentUser: AuthenticatedUser,
    dto: UpdateProfileDto,
  ): Promise<UserProfileResponseDto> {
    if (!isValidObjectId(currentUser.userId)) {
      throw new UnauthorizedException('Invalid authenticated user');
    }

    const rawInput = dto as unknown as Record<string, unknown>;
    if ('role' in rawInput || 'status' in rawInput) {
      throw new ForbiddenException(
        'Editing role or account status is forbidden',
      );
    }

    const existingUser = await this.findActiveProfileById(currentUser.userId);

    const setFields: Record<string, unknown> = {};
    const unsetFields: Record<string, 1> = {};

    if (dto.firstName !== undefined) {
      setFields.firstName = dto.firstName.trim();
    }
    if (dto.lastName !== undefined) {
      setFields.lastName = dto.lastName.trim();
    }
    if (dto.phone !== undefined) {
      const phone = dto.phone.trim();
      if (phone) {
        setFields.phone = phone;
      } else {
        unsetFields.phone = 1;
      }
    }
    if (dto.avatarUrl !== undefined) {
      const avatarUrl = dto.avatarUrl.trim();
      if (avatarUrl) {
        setFields.avatarUrl = avatarUrl;
      } else {
        unsetFields.avatarUrl = 1;
      }
    }
    if (dto.bio !== undefined) {
      const bio = dto.bio.trim();
      if (bio) {
        setFields.bio = bio;
      } else {
        unsetFields.bio = 1;
      }
    }
    if (dto.nationality !== undefined) {
      const nationality = dto.nationality.trim().toUpperCase();
      if (nationality) {
        setFields.nationality = nationality;
      } else {
        unsetFields.nationality = 1;
      }
    }
    if (dto.preferredCurrency !== undefined) {
      const currency = dto.preferredCurrency.trim().toUpperCase();
      const supported =
        await this.referenceDataService.isCurrencySupported(currency);
      if (!supported) {
        throw new BadRequestException(
          `Unsupported preferred currency: ${currency}`,
        );
      }
      setFields.preferredCurrency = currency;
    }
    if (dto.emailNotificationsEnabled !== undefined) {
      setFields.emailNotificationsEnabled = dto.emailNotificationsEnabled;
    }

    const updateOps: Record<string, unknown> = {};
    if (Object.keys(setFields).length > 0) {
      updateOps.$set = setFields;
    }
    if (Object.keys(unsetFields).length > 0) {
      updateOps.$unset = unsetFields;
    }

    if (Object.keys(updateOps).length === 0) {
      return this.toProfileResponse(existingUser);
    }

    const updated = await this.userModel
      .findByIdAndUpdate(currentUser.userId, updateOps, {
        returnDocument: 'after',
      })
      .select(
        '-passwordHash -emailVerificationToken -passwordResetToken -passwordResetExpiresAt',
      )
      .lean<LeanUserProfile | null>();

    return this.toProfileResponse(updated ?? existingUser);
  }

  /**
   * Deactivates a registered traveler's account, records deactivatedAt,
   * revokes all active UserSessions, and returns httpOnly cookie-clearing options.
   */
  async deactivateMyAccount(
    currentUser: AuthenticatedUser,
  ): Promise<DeactivateAccountResult> {
    if (!isValidObjectId(currentUser.userId)) {
      throw new UnauthorizedException('Invalid authenticated user');
    }

    if (currentUser.role !== Role.REGISTERED_USER) {
      throw new ForbiddenException(
        'Only registered traveler accounts can self-deactivate',
      );
    }

    const user = await this.userModel.findById(currentUser.userId).lean();
    if (!user) {
      throw new NotFoundException('User account not found');
    }

    if (user.role !== Role.REGISTERED_USER) {
      throw new ForbiddenException(
        'Only registered traveler accounts can self-deactivate',
      );
    }

    if (user.status !== AccountStatus.ACTIVE) {
      throw new ForbiddenException(
        `Account is already ${user.status.toLowerCase()}`,
      );
    }

    const deactivatedAt = new Date();
    await this.userModel.findByIdAndUpdate(
      user._id,
      {
        $set: {
          status: AccountStatus.DEACTIVATED,
          deactivatedAt,
        },
      },
      { returnDocument: 'after' },
    );

    await this.sessionModel.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: deactivatedAt } },
    );

    const cookieName = this.configService.get<string>(
      'jwt.cookieName',
      'access_token',
    );
    const cookieSecure = this.configService.get<boolean>(
      'jwt.cookieSecure',
      false,
    );
    const cookieSameSite = this.configService.get<'lax' | 'strict' | 'none'>(
      'jwt.cookieSameSite',
      'lax',
    );
    const cookieDomain = this.configService.get<string>('jwt.cookieDomain');

    return {
      response: {
        message: 'Account deactivated successfully',
        status: AccountStatus.DEACTIVATED,
        deactivatedAt,
      },
      cookieName,
      clearCookieOptions: {
        httpOnly: true,
        sameSite: cookieSameSite,
        secure: cookieSecure,
        path: '/',
        ...(cookieDomain ? { domain: cookieDomain } : {}),
      },
    };
  }

  private async findActiveProfileById(
    userId: string,
  ): Promise<LeanUserProfile> {
    const user = await this.userModel
      .findById(userId)
      .select(
        '-passwordHash -emailVerificationToken -passwordResetToken -passwordResetExpiresAt',
      )
      .lean<LeanUserProfile | null>();

    if (!user) {
      throw new NotFoundException('User account not found');
    }

    if (user.status !== AccountStatus.ACTIVE) {
      throw new ForbiddenException(`Account is ${user.status.toLowerCase()}`);
    }

    return user;
  }

  private toAssignmentSummary(
    assignment: LeanModeratorAssignment,
  ): ModeratorAssignmentSummaryDto {
    const airlineId = assignment.airline
      ? String(assignment.airline)
      : undefined;
    const hotelId = assignment.hotel ? String(assignment.hotel) : undefined;
    const providerId = airlineId ?? hotelId;

    return {
      id: String(assignment._id),
      providerType: assignment.providerType,
      ...(providerId !== undefined ? { providerId } : {}),
      ...(airlineId !== undefined ? { airlineId } : {}),
      ...(hotelId !== undefined ? { hotelId } : {}),
      assignedBy: String(assignment.assignedBy),
      isActive: assignment.isActive,
      ...(assignment.createdAt !== undefined
        ? { createdAt: assignment.createdAt }
        : {}),
      ...(assignment.updatedAt !== undefined
        ? { updatedAt: assignment.updatedAt }
        : {}),
    };
  }

  private toProfileResponse(
    user: LeanUserProfile,
    moderatorAssignment?: ModeratorAssignmentSummaryDto | null,
  ): UserProfileResponseDto {
    return {
      id: String(user._id),
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      ...(user.phone !== undefined ? { phone: user.phone } : {}),
      ...(user.avatarUrl !== undefined ? { avatarUrl: user.avatarUrl } : {}),
      ...(user.bio !== undefined ? { bio: user.bio } : {}),
      ...(user.nationality !== undefined
        ? { nationality: user.nationality }
        : {}),
      preferredCurrency: user.preferredCurrency,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
      emailNotificationsEnabled: user.emailNotificationsEnabled !== false,
      mustChangePassword: Boolean(user.mustChangePassword),
      ...(user.lastLoginAt !== undefined
        ? { lastLoginAt: user.lastLoginAt }
        : {}),
      ...(user.suspendedAt !== undefined
        ? { suspendedAt: user.suspendedAt }
        : {}),
      ...(user.suspendedReason !== undefined
        ? { suspendedReason: user.suspendedReason }
        : {}),
      ...(user.deactivatedAt !== undefined
        ? { deactivatedAt: user.deactivatedAt }
        : {}),
      ...(moderatorAssignment !== undefined ? { moderatorAssignment } : {}),
      ...(user.createdAt !== undefined ? { createdAt: user.createdAt } : {}),
      ...(user.updatedAt !== undefined ? { updatedAt: user.updatedAt } : {}),
    };
  }
}
