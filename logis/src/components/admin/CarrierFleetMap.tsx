/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface FleetMapDriver {
  id: string;
  driverName: string;
  latitude?: number | null;
  longitude?: number | null;
  online?: boolean;
  city?: string;
  availability?: string;
}

interface CarrierFleetMapProps {
  drivers: FleetMapDriver[];
  onSelect?: (id: string) => void;
}

export const CarrierFleetMap: React.FC<CarrierFleetMapProps> = ({ drivers, onSelect }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (!mapRef.current) {
      mapRef.current = L.map(containerRef.current, { scrollWheelZoom: false }).setView([40.4093, 49.8671], 7);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(mapRef.current);
    }

    const map = mapRef.current;
    const layer = L.layerGroup().addTo(map);
    const points: L.LatLngExpression[] = [];

    drivers.forEach((driver) => {
      if (driver.latitude == null || driver.longitude == null) return;
      const latLng: L.LatLngExpression = [driver.latitude, driver.longitude];
      points.push(latLng);
      const marker = L.circleMarker(latLng, {
        radius: 8,
        color: driver.online ? '#059669' : '#64748b',
        fillColor: driver.online ? '#10b981' : '#94a3b8',
        fillOpacity: 0.9,
        weight: 2,
      });
      marker.bindPopup(
        `<strong>${driver.driverName}</strong><br/>${driver.city || ''}<br/>${driver.online ? 'Online' : 'Offline'}`,
      );
      marker.on('click', () => onSelect?.(driver.id));
      marker.addTo(layer);
    });

    if (points.length > 0) {
      map.fitBounds(L.latLngBounds(points), { padding: [24, 24], maxZoom: 10 });
    }

    setTimeout(() => map.invalidateSize(), 80);

    return () => {
      layer.remove();
    };
  }, [drivers, onSelect]);

  useEffect(() => {
    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  return <div ref={containerRef} className="h-80 w-full rounded-2xl overflow-hidden border border-slate-200" />;
};
