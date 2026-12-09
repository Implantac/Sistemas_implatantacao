import { Loader } from '@googlemaps/js-api-loader';

// Cache para armazenar resultados de geocoding
const geocodingCache = new Map<string, { lat: number; lng: number; formattedAddress: string }>();
const reverseGeocodingCache = new Map<string, string>();

let googleMapsLoader: Loader | null = null;
let mapsApi: MapsApi | null = null;

interface GeocoderLocation {
  lat: () => number;
  lng: () => number;
}

interface GeocoderItem {
  geometry: { location: GeocoderLocation };
  formatted_address: string;
}

interface GeocoderResponse {
  results: GeocoderItem[];
}

interface GeocoderLike {
  geocode: (
    request: unknown,
    callback?: (results: GeocoderItem[] | null, status: string) => void
  ) => Promise<GeocoderResponse> | void;
}

interface DirectionsLeg {
  duration?: {
    value?: number;
    text?: string;
  };
}

interface DirectionsRoute {
  legs: DirectionsLeg[];
}

interface DirectionsResponse {
  routes: DirectionsRoute[];
}

interface DirectionsServiceLike {
  route: (
    request: unknown,
    callback: (result: DirectionsResponse | null, status: string) => void
  ) => void;
}

interface MapsApi {
  Geocoder: { new (): GeocoderLike } | (() => GeocoderLike);
  DirectionsService: { new (): DirectionsServiceLike } | (() => DirectionsServiceLike);
  LatLng: new (lat: number, lng: number) => unknown;
  geometry: {
    spherical: {
      computeDistanceBetween: (origin: unknown, destination: unknown) => number;
    };
  };
  DirectionsStatus: { OK: string };
  TravelMode: Record<string, string>;
  UnitSystem: { METRIC: string };
}

const getGoogleMapsAPI = async () => {
  if (mapsApi) return mapsApi;

  // Reutiliza o objeto Google Maps já carregado, quando disponível.
  if (typeof window !== 'undefined') {
    const fromWindow = (window as unknown as { google?: { maps?: MapsApi } }).google?.maps;
    if (fromWindow) {
      mapsApi = fromWindow;
      return mapsApi;
    }
  }

  if (!googleMapsLoader) {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
    const LoaderCtor = Loader as unknown as { new (options: unknown): Loader; (options: unknown): Loader };

    const options = {
      apiKey,
      version: 'weekly',
      libraries: ['places', 'geometry']
    };

    try {
      googleMapsLoader = new LoaderCtor(options);
    } catch {
      googleMapsLoader = LoaderCtor(options);
    }
  }

  mapsApi = (await googleMapsLoader.load()) as unknown as MapsApi;
  return mapsApi;
};

export interface GeocodingResult {
  lat: number;
  lng: number;
  formattedAddress: string;
}

const geocodeRequest = async (geocoder: GeocoderLike, request: unknown): Promise<GeocoderResponse> => {
  if (!geocoder || typeof geocoder.geocode !== 'function') {
    throw new Error('Geocoder indisponível');
  }

  // Dá suporte tanto a implementações com callback quanto com Promise.
  return new Promise((resolve, reject) => {
    let settled = false;

    const callback = (results: GeocoderItem[] | null, status: string) => {
      if (settled) return;
      settled = true;

      if (status === 'OK') {
        resolve({ results: results || [] });
        return;
      }

      if (status === 'ZERO_RESULTS') {
        resolve({ results: [] });
        return;
      }

      reject(new Error(`Geocode request failed: ${status}`));
    };

    try {
      const maybePromise = geocoder.geocode(request, callback);

      if (maybePromise && typeof (maybePromise as Promise<GeocoderResponse>).then === 'function') {
        (maybePromise as Promise<GeocoderResponse>)
          .then((response) => {
            if (settled) return;
            settled = true;
            resolve(response);
          })
          .catch((error: unknown) => {
            if (settled) return;
            settled = true;
            reject(error);
          });
      }
    } catch (error) {
      if (!settled) {
        settled = true;
        reject(error);
      }
    }
  });
};

const createMapsInstance = <T>(Ctor: { new (): T } | (() => T)): T => {
  try {
    return new (Ctor as { new (): T })();
  } catch {
    return (Ctor as () => T)();
  }
};

/**
 * Converte um endereço em coordenadas (geocoding)
 */
export const geocodeAddress = async (address: string): Promise<GeocodingResult | null> => {
  try {
    // Verificar cache primeiro
    if (geocodingCache.has(address)) {
      return geocodingCache.get(address)!;
    }

    const maps = await getGoogleMapsAPI();
    const geocoder = createMapsInstance(maps.Geocoder);

    const response = await geocodeRequest(geocoder, { address });

    if (response.results && response.results.length > 0) {
      const result = response.results[0];
      const location = result.geometry.location;
      const formattedAddress = result.formatted_address;

      const geocodingResult: GeocodingResult = {
        lat: location.lat(),
        lng: location.lng(),
        formattedAddress
      };

      // Armazenar no cache
      geocodingCache.set(address, geocodingResult);

      return geocodingResult;
    }

    return null;
  } catch (error) {
    console.error('Erro no geocoding:', error);
    return null;
  }
};

/**
 * Converte coordenadas em endereço (reverse geocoding)
 */
export const reverseGeocode = async (lat: number, lng: number): Promise<string | null> => {
  try {
    const cacheKey = `${lat},${lng}`;

    // Verificar cache primeiro
    if (reverseGeocodingCache.has(cacheKey)) {
      return reverseGeocodingCache.get(cacheKey)!;
    }

    const maps = await getGoogleMapsAPI();
    const geocoder = createMapsInstance(maps.Geocoder);

    const response = await geocodeRequest(geocoder, {
      location: { lat, lng }
    });

    if (response.results && response.results.length > 0) {
      const formattedAddress = response.results[0].formatted_address;

      // Armazenar no cache
      reverseGeocodingCache.set(cacheKey, formattedAddress);

      return formattedAddress;
    }

    return null;
  } catch (error) {
    console.error('Erro no reverse geocoding:', error);
    return null;
  }
};

/**
 * Calcula a distância entre dois pontos em quilômetros
 */
export const calculateDistance = async (
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<number | null> => {
  try {
    const maps = await getGoogleMapsAPI();

    const originLatLng = new maps.LatLng(origin.lat, origin.lng);
    const destLatLng = new maps.LatLng(destination.lat, destination.lng);

    const distance = maps.geometry.spherical.computeDistanceBetween(originLatLng, destLatLng);

    // Converter metros para quilômetros
    return distance / 1000;
  } catch (error) {
    console.error('Erro ao calcular distância:', error);
    return null;
  }
};

/**
 * Calcula o tempo estimado de viagem entre dois pontos
 */
export const calculateTravelTime = async (
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number },
  mode: 'driving' | 'walking' | 'bicycling' | 'transit' = 'driving'
): Promise<{ duration: number; durationText: string } | null> => {
  try {
    const maps = await getGoogleMapsAPI();
    const directionsService = createMapsInstance(maps.DirectionsService);

    const request = {
      origin: { lat: origin.lat, lng: origin.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: maps.TravelMode[mode.toUpperCase()],
      unitSystem: maps.UnitSystem.METRIC
    };

    const response = await new Promise<DirectionsResponse>((resolve, reject) => {
      directionsService.route(request, (result: DirectionsResponse | null, status: string) => {
        if (status === maps.DirectionsStatus.OK && result) {
          resolve(result);
        } else {
          reject(new Error(`Directions request failed: ${status}`));
        }
      });
    });

    if (response.routes && response.routes.length > 0) {
      const route = response.routes[0];
      const leg = route.legs[0];

      return {
        duration: leg.duration?.value || 0, // em segundos
        durationText: leg.duration?.text || ''
      };
    }

    return null;
  } catch (error) {
    console.error('Erro ao calcular tempo de viagem:', error);
    return null;
  }
};

/**
 * Limpa o cache de geocoding
 */
export const clearGeocodingCache = () => {
  geocodingCache.clear();
  reverseGeocodingCache.clear();
};
