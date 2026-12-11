import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { FavouriteTargetType } from '../../../common/enums';

export type FavouriteDocument = HydratedDocument<Favourite>;

@Schema({ timestamps: true, collection: 'favourites' })
export class Favourite {
  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  })
  user: Types.ObjectId;

  @Prop({
    type: String,
    enum: Object.values(FavouriteTargetType),
    required: true,
    index: true,
  })
  targetType: FavouriteTargetType;

  @Prop({
    type: SchemaTypes.ObjectId,
    required: true,
    index: true,
  })
  targetId: Types.ObjectId;
}

export const FavouriteSchema = SchemaFactory.createForClass(Favourite);
FavouriteSchema.index(
  { user: 1, targetType: 1, targetId: 1 },
  { unique: true },
);
FavouriteSchema.index({ user: 1, createdAt: -1 });
