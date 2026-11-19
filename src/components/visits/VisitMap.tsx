import React, { useState, useCallback } from 'react';
import { GoogleMap, Marker, InfoWindow, useJsApiLoader } from '@react-google-maps/api';
import { MapPin, ExternalLink } from 'lucide-react';
import { Visit } from '../../types';

interface VisitMapProps {
  visit: Visit;
  height?: string;
  zoom?: number;
  showInfoWindow?: boolean;
  className?: string;
}

const defaultCenter = {
  lat: -23.550520, // São Paulo como padrão
  lng: -46.633308
};

const mapContainerStyle = {
  width: '100%',
  height: '300px'
};

export default function VisitMap({
  visit,
  height = '300px',
  zoom = 15,
  showInfoWindow = true,
  className = ''
}: VisitMapProps) {
  const [selectedMarker, setSelectedMarker] = useState<Visit | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
    libraries: ['places']
  });

  const center = visit.location ? {
    lat: visit.location.lat,
    lng: visit.location.lng
  } : defaultCenter;

  const handleMarkerClick = useCallback(() => {
    setSelectedMarker(visit);
  }, [visit]);

  const handleCloseInfoWindow = useCallback(() => {
    setSelectedMarker(null);
  }, []);

  const handleOpenInGoogleMaps = useCallback(() => {
    if (visit.location) {
      const url = `https://www.google.com/maps/search/?api=1&query=${visit.location.lat},${visit.location.lng}`;
      window.open(url, '_blank');
    } else {
      // Fallback para busca por endereço
      const encodedAddress = encodeURIComponent(visit.address);
      const url = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
      window.open(url, '_blank');
    }
  }, [visit]);

  if (loadError) {
    return (
      <div className={`bg-gray-100 rounded-lg flex items-center justify-center ${className}`}
           style={{ height }}>
        <div className="text-center text-gray-500">
          <MapPin className="w-8 h-8 mx-auto mb-2" />
          <p>Erro ao carregar o mapa</p>
          <p className="text-sm">Verifique a configuração da API do Google Maps</p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className={`bg-gray-100 rounded-lg flex items-center justify-center animate-pulse ${className}`}
           style={{ height }}>
        <div className="text-center text-gray-500">
          <MapPin className="w-8 h-8 mx-auto mb-2 animate-spin" />
          <p>Carregando mapa...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-lg overflow-hidden border ${className}`}>
      <GoogleMap
        mapContainerStyle={{ ...mapContainerStyle, height }}
        center={center}
        zoom={zoom}
        options={{
          zoomControl: true,
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
          gestureHandling: 'cooperative'
        }}
      >
        {visit.location && (
          <Marker
            position={{
              lat: visit.location.lat,
              lng: visit.location.lng
            }}
            onClick={handleMarkerClick}
            icon={{
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="16" cy="16" r="16" fill="#3B82F6"/>
                  <path d="M16 8C12.13 8 9 11.13 9 15c0 5.25 7 11 7 11s7-5.75 7-11c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="white"/>
                </svg>
              `),
              scaledSize: new google.maps.Size(32, 32),
              anchor: new google.maps.Point(16, 32)
            }}
          />
        )}

        {showInfoWindow && selectedMarker && (
          <InfoWindow
            position={{
              lat: selectedMarker.location!.lat,
              lng: selectedMarker.location!.lng
            }}
            onCloseClick={handleCloseInfoWindow}
          >
            <div className="p-2 max-w-xs">
              <h3 className="font-semibold text-gray-900 mb-1">
                {selectedMarker.title}
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                {selectedMarker.clientName}
              </p>
              <p className="text-sm text-gray-500 mb-3">
                {selectedMarker.location?.formattedAddress || selectedMarker.address}
              </p>
              <button
                onClick={handleOpenInGoogleMaps}
                className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                <ExternalLink className="w-4 h-4" />
                Abrir no Google Maps
              </button>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}
