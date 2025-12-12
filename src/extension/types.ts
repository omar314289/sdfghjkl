export type MapsCoordinates = {
  lat?: number;
  lng?: number;
};

export type MapsScrapeRecord = {
  source: 'google_maps';
  scrapedAt: string;

  name: string;
  businessId?: string;
  googleUrl: string;

  website?: string;
  email?: string;

  address?: string;
  phone?: string;

  rating?: number;
  reviewCount?: number;

  lat?: number;
  lng?: number;

  category?: string;
  plusCode?: string;
};
