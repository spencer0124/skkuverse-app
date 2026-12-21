export interface PlaceLinkInput {
  lat: number;
  lng: number;
  name: string;
}

function percentEncodedQuery(params: Record<string, string | number>): string {
  return Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join('&');
}

export function nmapPlaceUrl({ lat, lng, name }: PlaceLinkInput, appname: string): string {
  return `nmap://place?${percentEncodedQuery({ lat, lng, name, appname })}`;
}

export function naverWebMapUrl({ lat, lng, name }: PlaceLinkInput): string {
  return `https://m.map.naver.com/map.naver?${percentEncodedQuery({ lat, lng, dlevel: 13, pinTitle: name, pinType: 'SITE' })}`;
}
