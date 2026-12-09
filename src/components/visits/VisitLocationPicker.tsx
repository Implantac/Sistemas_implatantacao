import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleMap, Marker, Autocomplete, useJsApiLoader } from '@react-google-maps/api';
import { MapPin, Navigation, Search, X } from 'lucide-react';
import { Button } from '../common/Button';
import { geocodeAddress, reverseGeocode, GeocodingResult } from '../../lib/geocoding';
