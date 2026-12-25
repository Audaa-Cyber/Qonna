"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

type Props = { latitude: number; longitude: number; onPick: (latitude: number, longitude: number) => void };

export default function LocationMap({ latitude, longitude, onPick }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const onPickRef = useRef(onPick);
  const positionRef = useRef({ latitude, longitude });
  useEffect(() => { onPickRef.current = onPick; }, [onPick]);
  useEffect(() => { positionRef.current = { latitude, longitude }; }, [latitude, longitude]);

  useEffect(() => {
    let disposed = false;
    let clickHandler: ((event: { latlng: { lat: number; lng: number } }) => void) | null = null;
    void import("leaflet").then((L) => {
      if (disposed || !containerRef.current || mapRef.current) return;
      const map = L.map(containerRef.current, { zoomControl: true, scrollWheelZoom: true }).setView([positionRef.current.latitude, positionRef.current.longitude], 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      }).addTo(map);
      const pinIcon = L.divIcon({ className: "qonna-map-marker", html: "<span></span>", iconSize: [26, 26], iconAnchor: [13, 13] });
      const marker = L.marker([positionRef.current.latitude, positionRef.current.longitude], { draggable: true, icon: pinIcon }).addTo(map);
      marker.on("dragend", () => { const point = marker.getLatLng(); onPickRef.current(point.lat, point.lng); });
      clickHandler = (event) => { marker.setLatLng([event.latlng.lat, event.latlng.lng]); onPickRef.current(event.latlng.lat, event.latlng.lng); };
      map.on("click", clickHandler);
      mapRef.current = map;
      markerRef.current = marker;
      window.setTimeout(() => map.invalidateSize(), 80);
    });
    return () => {
      disposed = true;
      if (mapRef.current && clickHandler) mapRef.current.off("click", clickHandler);
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([latitude, longitude]);
    mapRef.current.setView([latitude, longitude], Math.max(mapRef.current.getZoom(), 13), { animate: true });
  }, [latitude, longitude]);

  return <div className="location-map" ref={containerRef} role="application" aria-label="Map. Click or drag the pin to select your farm location." />;
}
