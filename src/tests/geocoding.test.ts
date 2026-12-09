import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from 'vitest';
import { geocodeAddress, reverseGeocode, calculateDistance, calculateTravelTime, clearGeocodingCache } from '../lib/geocoding';

// Mock do Google Maps API
const mockGeocoder = {
  geocode: vi.fn()
};

const mockDirectionsService = {
  route: vi.fn()
};

const mockGeometry = {
  spherical: {
    computeDistanceBetween: vi.fn()
  }
};

const mockLatLng = vi.fn(function MockLatLng(lat: number, lng: number) {
  return { lat, lng };
});

vi.mock('@googlemaps/js-api-loader', () => ({
  Loader: vi.fn().mockImplementation(function MockLoader() {
    return {
      load: vi.fn().mockResolvedValue({
        Geocoder: vi.fn(function MockGeocoder() {
          return mockGeocoder;
        }),
        DirectionsService: vi.fn(function MockDirectionsService() {
          return mockDirectionsService;
        }),
        LatLng: mockLatLng,
        geometry: mockGeometry,
        DirectionsStatus: {
          OK: 'OK'
        },
        TravelMode: {
          DRIVING: 'DRIVING',
          WALKING: 'WALKING',
          BICYCLING: 'BICYCLING',
          TRANSIT: 'TRANSIT'
        },
        UnitSystem: {
          METRIC: 'METRIC'
        }
      })
    };
  })
}));

describe('Geocoding Service', () => {
  const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

  beforeEach(() => {
    vi.clearAllMocks();
    clearGeocodingCache();
  });

  afterEach(() => {
    consoleErrorSpy.mockClear();
  });

  afterAll(() => {
    consoleErrorSpy.mockRestore();
  });

  describe('geocodeAddress', () => {
    it('should geocode an address successfully', async () => {
      const mockResult = {
        geometry: {
          location: {
            lat: () => -23.550520,
            lng: () => -46.633308
          }
        },
        formatted_address: 'São Paulo, SP, Brasil'
      };

      mockGeocoder.geocode.mockImplementation((request, callback) => {
        callback([mockResult], 'OK');
      });

      const result = await geocodeAddress('São Paulo, SP');

      expect(result).toEqual({
        lat: -23.550520,
        lng: -46.633308,
        formattedAddress: 'São Paulo, SP, Brasil'
      });
      expect(mockGeocoder.geocode).toHaveBeenCalledWith({ address: 'São Paulo, SP' }, expect.any(Function));
    });

    it('should return null for invalid address', async () => {
      mockGeocoder.geocode.mockImplementation((request, callback) => {
        callback([], 'ZERO_RESULTS');
      });

      const result = await geocodeAddress('Endereço inexistente');

      expect(result).toBeNull();
    });

    it('should use cache for repeated requests', async () => {
      const mockResult = {
        geometry: {
          location: {
            lat: () => -23.550520,
            lng: () => -46.633308
          }
        },
        formatted_address: 'São Paulo, SP, Brasil'
      };

      mockGeocoder.geocode.mockImplementation((request, callback) => {
        callback([mockResult], 'OK');
      });

      // First call
      await geocodeAddress('São Paulo, SP');
      // Second call should use cache
      await geocodeAddress('São Paulo, SP');

      expect(mockGeocoder.geocode).toHaveBeenCalledTimes(1);
    });

    it('should handle API errors', async () => {
      mockGeocoder.geocode.mockImplementation(() => {
        throw new Error('API Error');
      });

      const result = await geocodeAddress('São Paulo, SP');

      expect(result).toBeNull();
    });
  });

  describe('reverseGeocode', () => {
    it('should reverse geocode coordinates successfully', async () => {
      const mockResult = {
        formatted_address: 'São Paulo, SP, Brasil'
      };

      mockGeocoder.geocode.mockImplementation((request, callback) => {
        callback([mockResult], 'OK');
      });

      const result = await reverseGeocode(-23.550520, -46.633308);

      expect(result).toBe('São Paulo, SP, Brasil');
      expect(mockGeocoder.geocode).toHaveBeenCalledWith({
        location: { lat: -23.550520, lng: -46.633308 }
      }, expect.any(Function));
    });

    it('should return null when no results', async () => {
      mockGeocoder.geocode.mockImplementation((request, callback) => {
        callback([], 'ZERO_RESULTS');
      });

      const result = await reverseGeocode(-23.550520, -46.633308);

      expect(result).toBeNull();
    });

    it('should use cache for repeated requests', async () => {
      const mockResult = {
        formatted_address: 'São Paulo, SP, Brasil'
      };

      mockGeocoder.geocode.mockImplementation((request, callback) => {
        callback([mockResult], 'OK');
      });

      // First call
      await reverseGeocode(-23.550520, -46.633308);
      // Second call should use cache
      await reverseGeocode(-23.550520, -46.633308);

      expect(mockGeocoder.geocode).toHaveBeenCalledTimes(1);
    });
  });

  describe('calculateDistance', () => {
    it('should calculate distance between two points', async () => {
      mockGeometry.spherical.computeDistanceBetween.mockReturnValue(10000); // 10km in meters

      const result = await calculateDistance(
        { lat: -23.550520, lng: -46.633308 },
        { lat: -22.906847, lng: -43.172896 }
      );

      expect(result).toBe(10); // Should return km
      expect(mockLatLng).toHaveBeenCalledTimes(2);
      expect(mockGeometry.spherical.computeDistanceBetween).toHaveBeenCalledTimes(1);
    });

    it('should return null on error', async () => {
      mockGeometry.spherical.computeDistanceBetween.mockImplementation(() => {
        throw new Error('Calculation error');
      });

      const result = await calculateDistance(
        { lat: -23.550520, lng: -46.633308 },
        { lat: -22.906847, lng: -43.172896 }
      );

      expect(result).toBeNull();
    });
  });

  describe('calculateTravelTime', () => {
    it('should calculate travel time successfully', async () => {
      const mockResponse = {
        routes: [{
          legs: [{
            duration: { value: 1800, text: '30 mins' } // 30 minutes
          }]
        }]
      };

      mockDirectionsService.route.mockImplementation((request, callback) => {
        callback(mockResponse, 'OK');
      });

      const result = await calculateTravelTime(
        { lat: -23.550520, lng: -46.633308 },
        { lat: -22.906847, lng: -43.172896 },
        'driving'
      );

      expect(result).toEqual({
        duration: 1800,
        durationText: '30 mins'
      });
    });

    it('should return null when no routes found', async () => {
      mockDirectionsService.route.mockImplementation((request, callback) => {
        callback({ routes: [] }, 'OK');
      });

      const result = await calculateTravelTime(
        { lat: -23.550520, lng: -46.633308 },
        { lat: -22.906847, lng: -43.172896 }
      );

      expect(result).toBeNull();
    });

    it('should handle API errors', async () => {
      mockDirectionsService.route.mockImplementation((request, callback) => {
        callback(null, 'REQUEST_DENIED');
      });

      const result = await calculateTravelTime(
        { lat: -23.550520, lng: -46.633308 },
        { lat: -22.906847, lng: -43.172896 }
      );

      expect(result).toBeNull();
    });
  });

  describe('clearGeocodingCache', () => {
    it('should clear all caches', () => {
      // This is mainly a smoke test since we can't easily verify internal state
      expect(() => clearGeocodingCache()).not.toThrow();
    });
  });
});
