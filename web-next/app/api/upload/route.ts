import { put } from '@vercel/blob';

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File;

  if (!file || !(file instanceof File)) {
    return Response.json(
      { error: 'No file in field "file"' },
      { status: 400 }
    );
  }

  const blob = await put(file.name, file, {
    access: 'private',
  });

  return Response.json(blob);
}
