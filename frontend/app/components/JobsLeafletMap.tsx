"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { CATEGORY_COLORS, formatPriceRange } from "@/lib/constants";
import type { JobWithClient } from "@/lib/services/jobService";

type JobsLeafletMapProps = {
  jobs: JobWithClient[];
  center: [number, number];
  userLocation: [number, number] | null;
  radiusKm: number | null;
};

function createCategoryIcon(category: string) {
  const color = CATEGORY_COLORS[category] || "#525866";
  return L.divIcon({
    html: `<div style="background:${color};width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:2.5px solid #fff;">
      <svg width="13" height="13" fill="white" viewBox="0 0 24 24"><path d="M12 2L2 10h3v10h5v-6h4v6h5V10h3L12 2z"/></svg>
    </div>`,
    className: "majstruj-marker",
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function JobsLeafletMap({
  jobs,
  center,
  userLocation,
  radiusKm,
}: JobsLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center,
      zoom: 8,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(center, userLocation ? 10 : 7, { animate: true });
  }, [center, userLocation]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (userLocation) {
      L.circleMarker(userLocation, {
        radius: 8,
        fillColor: "#141619",
        color: "#D97706",
        weight: 3,
        fillOpacity: 1,
      })
        .bindPopup("<strong>Vaša poloha</strong>")
        .addTo(group);

      if (radiusKm) {
        L.circle(userLocation, {
          radius: radiusKm * 1000,
          color: "#D97706",
          fillColor: "#D97706",
          fillOpacity: 0.08,
          weight: 1.5,
        }).addTo(group);
      }
    }

    jobs.forEach((job) => {
      if (job.lat == null || job.lng == null) return;
      const html = `
        <div style="font-family:Inter,sans-serif;min-width:190px;">
          <div style="font-size:11px;font-weight:600;color:#92400E;margin-bottom:2px;">${escapeHtml(job.category)}</div>
          <div style="font-size:14px;font-weight:700;color:#141619;margin-bottom:4px;">${escapeHtml(job.title)}</div>
          <div style="font-size:12px;color:#525866;margin-bottom:6px;">${escapeHtml(job.location)}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <strong style="font-size:13px;color:#141619;">${escapeHtml(formatPriceRange(job.budget_min, job.budget_max))}</strong>
            <a href="/jobs/${encodeURIComponent(job.id)}" style="font-size:12px;font-weight:600;color:#D97706;text-decoration:none;">Detail →</a>
          </div>
        </div>
      `;
      L.marker([job.lat, job.lng], {
        icon: createCategoryIcon(job.category),
      })
        .bindPopup(html)
        .addTo(group);
    });
  }, [jobs, userLocation, radiusKm]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[520px] md:h-[600px] rounded-[12px] overflow-hidden border border-divider z-0"
    />
  );
}
