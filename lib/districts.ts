export type District = {
  slug: string;
  name: string;
  lat: number;
  lng: number;
};

// English `name` is the value stored in spots.district in the database.
export const DISTRICTS: District[] = [
  { slug: "kasaragod", name: "Kasaragod", lat: 12.5006, lng: 74.9852 },
  { slug: "kannur", name: "Kannur", lat: 11.8745, lng: 75.3704 },
  { slug: "wayanad", name: "Wayanad", lat: 11.6854, lng: 76.132 },
  { slug: "kozhikode", name: "Kozhikode", lat: 11.2588, lng: 75.7804 },
  { slug: "malappuram", name: "Malappuram", lat: 11.051, lng: 76.0711 },
  { slug: "palakkad", name: "Palakkad", lat: 10.7867, lng: 76.6548 },
  { slug: "thrissur", name: "Thrissur", lat: 10.5276, lng: 76.2144 },
  { slug: "ernakulam", name: "Ernakulam", lat: 9.9312, lng: 76.2673 },
  { slug: "idukki", name: "Idukki", lat: 9.9189, lng: 76.9816 },
  { slug: "kottayam", name: "Kottayam", lat: 9.5916, lng: 76.5222 },
  { slug: "alappuzha", name: "Alappuzha", lat: 9.4981, lng: 76.3388 },
  { slug: "pathanamthitta", name: "Pathanamthitta", lat: 9.2648, lng: 76.787 },
  { slug: "kollam", name: "Kollam", lat: 8.8932, lng: 76.6141 },
  { slug: "thiruvananthapuram", name: "Thiruvananthapuram", lat: 8.5241, lng: 76.9366 },
];

export function districtBySlug(slug: string): District | undefined {
  return DISTRICTS.find((district) => district.slug === slug);
}

export function districtSlug(name: string): string | undefined {
  return DISTRICTS.find((district) => district.name.toLowerCase() === name.toLowerCase())?.slug;
}

export function isDistrictName(value: string): boolean {
  return DISTRICTS.some((district) => district.name === value);
}
