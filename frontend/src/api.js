export async function api(path, body) {
  const response = await fetch('/api/' + path, body === undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}
export function health(sites) { return sites.filter(site => site.anomaly).length; }
