type TranslatorApi = {
  create: (options: {
    sourceLanguage: string;
    targetLanguage: string;
  }) => Promise<{ translate: (text: string) => Promise<string> }>;
};

export async function translateEnglish(text: string) {
  const api = (window as typeof window & { Translator?: TranslatorApi }).Translator;
  if (!api) throw Error("Penerjemah tidak tersedia");
  const engine = await api.create({ sourceLanguage: "en", targetLanguage: "id" });
  return engine.translate(text);
}
