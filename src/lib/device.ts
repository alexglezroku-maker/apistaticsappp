export function getDevice(req: Request): string | null {
  const id = req.headers.get("x-device-id");
  if (!id || !/^[a-zA-Z0-9-]{8,64}$/.test(id)) return null;
  return id;
}

export function jerr(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}
