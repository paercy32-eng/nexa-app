async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0];
  if (!file) return;

  if (file.size > 4 * 1024 * 1024) {
    setMsg('File is too large. Select an image under 4MB.');
    return;
  }

  setUploading(true);
  setMsg('');

  try {
    const fd = new FormData();
    fd.append('file', file);

    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      body: fd,
      // 注意：这里不要加 headers，浏览器会自动设置 multipart/form-data
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');

    setImageUrl(data.url);
    setMsg('✓ Image uploaded successfully');
  } catch (err: any) {
    setMsg(err.message || 'Upload failed');
  } finally {
    setUploading(false);
  }
}