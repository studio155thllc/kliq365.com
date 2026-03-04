'use client';

import type { PutBlobResult } from '@vercel/blob';
import { useState, useRef } from 'react';

export default function AvatarUploadPage() {
  const inputFileRef = useRef<HTMLInputElement>(null);
  const [blob, setBlob] = useState<PutBlobResult | null>(null);

  return (
    <main style={{ padding: '2rem', maxWidth: 480, margin: '0 auto' }}>
      <h1 style={{ marginBottom: '1rem' }}>Upload Your Avatar</h1>

      <form
        onSubmit={async (event) => {
          event.preventDefault();

          if (!inputFileRef.current?.files?.length) {
            alert('No file selected');
            return;
          }

          const file = inputFileRef.current.files[0];

          const response = await fetch(
            `/api/avatar/upload?filename=${encodeURIComponent(file.name)}`,
            {
              method: 'POST',
              body: file,
            }
          );

          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            alert(err?.error || 'Upload failed');
            return;
          }

          const newBlob = (await response.json()) as PutBlobResult;
          setBlob(newBlob);
        }}
      >
        <input
          name="file"
          ref={inputFileRef}
          type="file"
          accept="image/jpeg, image/png, image/webp"
          required
          style={{ display: 'block', marginBottom: '0.75rem' }}
        />
        <button type="submit">Upload</button>
      </form>

      {blob && (
        <div style={{ marginTop: '1.5rem' }}>
          <p>Blob url: <a href={blob.url} target="_blank" rel="noopener noreferrer">{blob.url}</a></p>
          <img src={blob.url} alt="Uploaded avatar" width={200} height={200} style={{ marginTop: '0.5rem', borderRadius: 8, objectFit: 'cover' }} />
        </div>
      )}
    </main>
  );
}
