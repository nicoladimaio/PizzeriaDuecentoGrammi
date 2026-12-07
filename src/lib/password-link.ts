// I link per scegliere la password li genera Firebase e porterebbero a una sua
// pagina: qui si tiene solo il codice e si porta alla pagina del sito
// (/riservato/password), che poi rimanda all'accesso. Niente import con alias
// "@/": il file gira anche sotto `node --test`.

export const PASSWORD_PAGE_PATH = "/riservato/password";

export const sitePasswordLink = (firebaseLink: string, siteUrl: string): string => {
  try {
    const code = new URL(firebaseLink).searchParams.get("oobCode");
    if (!code) return firebaseLink;
    return `${siteUrl}${PASSWORD_PAGE_PATH}?code=${encodeURIComponent(code)}`;
  } catch {
    return firebaseLink;
  }
};
