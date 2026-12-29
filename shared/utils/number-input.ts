export function parseNumberInput(value: unknown): number | null {
  const text = String(value ?? "").trim();
  return text === "" ? null : Number(text);
}
