export function validFormUrl(template, code) {
  if (typeof template !== 'string' || !template.startsWith('https://docs.google.com/forms/')
    || /\s/.test(template) || !code || template.split(code).length !== 2) return false;

  let url;
  try {
    url = new URL(template);
  } catch {
    return false;
  }
  if (!url || url.origin !== 'https://docs.google.com' || url.username || url.password || url.hash
    || !/^\/forms\/d\/(?:e\/)?[\w-]+\/viewform$/.test(url.pathname)) return false;

  const parameters = [...url.searchParams];
  const codeFields = parameters.filter(([key, value]) => /^entry\.\d+$/.test(key) && value === code);
  const sourceFields = parameters.filter(([key, value]) => key === 'usp' && ['pp_url', 'sf_link'].includes(value));
  return codeFields.length === 1 && sourceFields.length <= 1 && parameters.length === codeFields.length + sourceFields.length;
}
