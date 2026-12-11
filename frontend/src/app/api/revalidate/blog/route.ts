import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      postId?: unknown;
      authorId?: unknown;
    };

    revalidatePath('/blog');
    revalidatePath('/');

    if (typeof body.postId === 'string' && SAFE_ID_REGEX.test(body.postId)) {
      revalidatePath(`/blog/${body.postId}`);
    }
    if (typeof body.authorId === 'string' && SAFE_ID_REGEX.test(body.authorId)) {
      revalidatePath(`/blog/authors/${body.authorId}`);
    }

    return NextResponse.json({ revalidated: true });
  } catch {
    return NextResponse.json({ revalidated: false }, { status: 400 });
  }
}
