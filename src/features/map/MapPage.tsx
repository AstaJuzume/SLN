import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Select, Box, Text, Stack, SegmentedControl, ActionIcon, Button, Divider, Drawer, Group, Badge } from '@mantine/core';
import { Truck as TruckIcon, TruckTrailer, Eye, Package, Link as LinkIcon, ArrowsClockwise, X } from '@phosphor-icons/react';
import { useGetTrucksForMap, useGetTrailersForMap, useGetOrdersForMap } from './api/hooks';
import { parseCoordinates } from '@/features/orders/order-details';
import { PageHeader } from '@/components/common/PageHeader';
import { notifications } from '@mantine/notifications';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDateTime } from '@/utils/format';

const truckIcon = L.divIcon({
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#1E8E5A;border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:13px">🚛</div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const trailerIcon = L.divIcon({
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#195D9C;border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:13px">🚛</div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const staleIcon = L.divIcon({
  html: '<div style="width:28px;height:28px;border-radius:50%;background:#B7791F;border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:13px">⚠</div>',
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function getIcon(type: string, freshness: string) {
  if (freshness === 'Vėluojantys duomenys') return staleIcon;
  return type === 'Vilkikas' ? truckIcon : trailerIcon;
}

function FitBounds({ markers }: { markers: { lat: number; lng: number }[] }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [markers, map]);
  return null;
}

export default function MapPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('order');
  const { data: trucks } = useGetTrucksForMap();
  const { data: trailers } = useGetTrailersForMap();
  const { data: orders } = useGetOrdersForMap();
  const [typeFilter, setTypeFilter] = useState('all');
  const [managerFilter, setManagerFilter] = useState<string | null>(null);
  const [driverFilter, setDriverFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [freshnessFilter, setFreshnessFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  const allVehicles = useMemo(() => {
    const t = (trucks ?? []).map(tr => ({ ...tr, _type: 'Vilkikas' as const }));
    const tr = (trailers ?? []).map(tl => ({ ...tl, _type: 'Puspriekabė' as const }));
    return [...t, ...tr];
  }, [trucks, trailers]);

  const filteredVehicles = allVehicles.filter(v => {
    if (typeFilter === 'trucks' && v._type !== 'Vilkikas') return false;
    if (typeFilter === 'trailers' && v._type !== 'Puspriekabė') return false;
    if (freshnessFilter && v.tracking.freshness !== freshnessFilter) return false;
    const linkedOrder = orders?.find(o => o.truckId === v.id || o.trailerId === v.id);
    if (managerFilter && linkedOrder?.managerId !== managerFilter) return false;
    if (driverFilter && linkedOrder?.driverId !== driverFilter) return false;
    if (statusFilter && linkedOrder?.status !== statusFilter) return false;
    return true;
  });

  const mapMarkers = filteredVehicles.filter(v => v.tracking.lastLatitude && v.tracking.lastLongitude);
  const selected = allVehicles.find(v => v.id === selectedId);
  const selectedOrder = orders?.find(o => o.id === orderId) ?? orders?.find(o => o.truckId === selectedId || o.trailerId === selectedId);
  const planned = selectedOrder?.routePoints.flatMap(point => {
    const coordinates = parseCoordinates(point.coordinates ?? '');
    return coordinates ? [{ id: point.id, label: `${point.type}: ${point.city}`, coordinates }] : [];
  }) ?? [];
  const boundsMarkers = planned.length ? planned.map(point => ({ lat: point.coordinates[0], lng: point.coordinates[1] })) : mapMarkers.map(vehicle => ({ lat: vehicle.tracking.lastLatitude!, lng: vehicle.tracking.lastLongitude! }));
  const linkedVehicle = selected ? allVehicles.find(v => {
    if (!selectedOrder) return false;
    if (selected._type === 'Vilkikas') return v.id === selectedOrder.trailerId;
    return v.id === selectedOrder.truckId;
  }) : null;

  const managers = useMemo(() => {
    const set = new Map<string, string>();
    (orders ?? []).forEach(o => set.set(o.managerId, o.managerName));
    return Array.from(set.entries()).map(([value, label]) => ({ value, label }));
  }, [orders]);

  const drivers = useMemo(() => {
    const set = new Map<string, string>();
    (orders ?? []).forEach(o => {
      if (o.driverId) {
        const emp = (trucks ?? []).flatMap(t => t.assignments).find(a => a.driverId === o.driverId);
        set.set(o.driverId, emp?.driverName ?? o.driverId);
      }
    });
    return Array.from(set.entries()).map(([value, label]) => ({ value, label }));
  }, [orders, trucks]);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setDrawerOpen(true);
    const v = allVehicles.find(x => x.id === id);
    if (v?.tracking.lastLatitude && v?.tracking.lastLongitude && mapRef.current) {
      mapRef.current.setView([v.tracking.lastLatitude, v.tracking.lastLongitude], 8);
    }
  };

  return (
    <Box>
      <PageHeader title="Žemėlapis" code="E19" />
      <Group gap="md" align="flex-start">
        {/* Left panel — vehicle list */}
        <Box style={{ width: 300, flexShrink: 0 }}>
          <Stack gap="sm">
            <SegmentedControl value={typeFilter} onChange={setTypeFilter} data={[
              { label: 'Visi', value: 'all' },
              { label: 'Vilkikai', value: 'trucks' },
              { label: 'Puspriekabės', value: 'trailers' },
            ]} fullWidth size="sm" />
            <Select placeholder="Vadybininkas: visi" data={managers} value={managerFilter} onChange={setManagerFilter} clearable size="sm" />
            <Select placeholder="Vairuotojas: visi" data={drivers} value={driverFilter} onChange={setDriverFilter} clearable size="sm" />
            <Select placeholder="Būsena: visos" data={[
              { value: 'Vykdomas', label: 'Vykdomas' },
              { value: 'Įvykdytas', label: 'Įvykdytas' },
              { value: 'Naujas', label: 'Naujas' },
              { value: 'Suplanuotas', label: 'Suplanuotas' },
            ]} value={statusFilter} onChange={setStatusFilter} clearable size="sm" />
            <Select placeholder="Aktualumas: visi" data={[
              { value: 'Aktualūs duomenys', label: 'Aktualūs duomenys' },
              { value: 'Vėluojantys duomenys', label: 'Vėluojantys duomenys' },
              { value: 'Duomenų nėra', label: 'Duomenų nėra' },
              { value: 'Nesusietas objektas', label: 'Nesusietas objektas' },
            ]} value={freshnessFilter} onChange={setFreshnessFilter} clearable size="sm" />
            <Divider />
            <Box style={{ maxHeight: 'calc(100vh - 340px)', overflowY: 'auto' }}>
              <Stack gap="xs">
                {filteredVehicles.map(v => {
                  const vOrder = orders?.find(o => o.truckId === v.id || o.trailerId === v.id);
                  return (
                    <Box
                      key={v.id}
                      onClick={() => handleSelect(v.id)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        backgroundColor: selectedId === v.id ? 'var(--color-accent-tint)' : 'transparent',
                        border: selectedId === v.id ? '1px solid var(--color-accent)' : '1px solid transparent',
                      }}
                    >
                      <Group gap="sm" justify="space-between" wrap="nowrap">
                        <Group gap="sm" wrap="nowrap">
                          {v._type === 'Vilkikas' ? <TruckIcon size={18} /> : <TruckTrailer size={18} />}
                          <Box style={{ minWidth: 0 }}>
                            <Text fw={500} fz="13px">{v.plate}</Text>
                            <Text fz="13px" c="var(--color-text-hint)" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.tracking.lastLocation ?? 'Vieta negauta'}</Text>
                            {v.tracking.lastMeasurementTime && (
                              <Text fz="13px" c="var(--color-text-hint)">{formatDateTime(v.tracking.lastMeasurementTime)}</Text>
                            )}
                          </Box>
                        </Group>
                      </Group>
                      <Group gap="xs" mt="xs" wrap="nowrap">
                        <StatusBadge status={v.tracking.freshness} />
                        {vOrder && <Text fz="13px" c="var(--color-text-secondary)">{vOrder.internalNumber}</Text>}
                      </Group>
                    </Box>
                  );
                })}
              </Stack>
            </Box>
          </Stack>
        </Box>

        {/* Map — fills remaining viewport height */}
        <Box style={{ flex: 1, position: 'relative', isolation: 'isolate', zIndex: 0 }}>
          <Box style={{ height: 'calc(100vh - 160px)', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
            <MapContainer
              center={[54.6892, 25.2798]}
              zoom={6}
              style={{ height: '100%', width: '100%' }}
              ref={(m) => { if (m) mapRef.current = m; }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap'
              />
              <FitBounds markers={boundsMarkers} />
              {planned.length > 1 && <Polyline positions={planned.map(point => point.coordinates)} pathOptions={{ color: '#195d9c' }} />}
              {planned.map(point => <CircleMarker key={point.id} center={point.coordinates} radius={8} pathOptions={{ color: '#195d9c', fillOpacity: 0.85 }}><Popup>{point.label}</Popup></CircleMarker>)}
              {mapMarkers.map(v => (
                <Marker
                  key={v.id}
                  position={[v.tracking.lastLatitude!, v.tracking.lastLongitude!]}
                  icon={getIcon(v._type, v.tracking.freshness)}
                  eventHandlers={{ click: () => handleSelect(v.id) }}
                >
                  <Popup>
                    <Text fw={500} fz="13px">{v.plate}</Text>
                    <Text fz="13px">{v.tracking.lastLocation}</Text>
                    <Text fz="13px" c="var(--color-text-hint)">{formatDateTime(v.tracking.lastMeasurementTime)}</Text>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </Box>

          {/* Legend */}
          <Box style={{ position: 'absolute', bottom: 16, right: 16, backgroundColor: 'var(--color-surface)', borderRadius: 8, padding: 12, border: '1px solid var(--color-border)', zIndex: 1000 }}>
            <Text fz="13px" fw={500} mb="xs">Duomenų aktualumas</Text>
            <Stack gap={4}>
              <Group gap="xs"><Box style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'var(--color-success)' }} /><Text fz="13px">Aktualūs duomenys</Text></Group>
              <Group gap="xs"><Box style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'var(--color-warning)' }} /><Text fz="13px">Vėluojantys duomenys</Text></Group>
              <Group gap="xs"><Box style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'var(--color-text-hint)' }} /><Text fz="13px">Duomenų nėra</Text></Group>
              <Group gap="xs"><Box style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'var(--color-text-hint)' }} /><Text fz="13px">Nesusietas objektas</Text></Group>
              <Divider my={4} />
              <Group gap="xs"><TruckIcon size={14} color="var(--color-success)" /><Text fz="13px">Vilkikas</Text></Group>
              <Group gap="xs"><TruckTrailer size={14} color="var(--color-accent)" /><Text fz="13px">Puspriekabė</Text></Group>
            </Stack>
          </Box>
        </Box>
      </Group>

      {/* Info drawer */}
      <Drawer
        opened={drawerOpen && !!selected}
        onClose={() => setDrawerOpen(false)}
        position="right"
        size={380}
        title={selected ? `${selected.plate}` : ''}
        withOverlay={false}
        zIndex={1100}
        styles={{ title: { fontSize: '18px', fontWeight: 600 } }}
      >
        {selected && (
          <Stack gap="md">
            <Group gap="sm">
              <Badge variant="light" color={selected._type === 'Vilkikas' ? 'green' : 'gray'}>{selected._type}</Badge>
              <StatusBadge status={selected.tracking.freshness} />
            </Group>
            <Box>
              <Text fz="13px" c="var(--color-text-hint)">Šaltinis</Text>
              <Text fz="15px">{selected.tracking.source}</Text>
            </Box>
            <Box>
              <Text fz="13px" c="var(--color-text-hint)">Vieta</Text>
              <Text fz="15px">{selected.tracking.lastLocation ?? 'Vieta negauta'}</Text>
              {selected.tracking.lastLatitude && (
                <Text fz="13px" c="var(--color-text-hint)">{selected.tracking.lastLatitude}, {selected.tracking.lastLongitude}</Text>
              )}
            </Box>
            <Box>
              <Text fz="13px" c="var(--color-text-hint)">Matavimo laikas</Text>
              <Text fz="15px">{formatDateTime(selected.tracking.lastMeasurementTime)}</Text>
            </Box>
            {selectedOrder && (
              <>
                <Divider />
                <Box>
                  <Text fz="13px" c="var(--color-text-hint)">Užsakymas</Text>
                  <Text fz="15px">{selectedOrder.internalNumber}</Text>
                </Box>
                <Box>
                  <Text fz="13px" c="var(--color-text-hint)">Maršrutas</Text>
                  <Text fz="15px">{selectedOrder.routePoints.find(p => p.type === 'Pakrovimas')?.city} → {selectedOrder.routePoints.find(p => p.type === 'Iškrovimas')?.city}</Text>
                </Box>
              </>
            )}
            {linkedVehicle && (
              <Box>
                <Text fz="13px" c="var(--color-text-hint)">Susietas transportas</Text>
                <Text fz="15px">{linkedVehicle.plate} ({linkedVehicle._type})</Text>
              </Box>
            )}
            <Divider />
            <Stack gap="xs">
              <Button variant="outline" size="sm" leftSection={<Eye size={16} />} onClick={() => navigate(selected._type === 'Vilkikas' ? `/vilkikai/${selected.id}` : `/puspriekabes/${selected.id}`)}>Atidaryti kortelę</Button>
              {selectedOrder && <Button variant="outline" size="sm" leftSection={<Package size={16} />} onClick={() => navigate(`/uzsakymai/${selectedOrder.id}`)}>Atidaryti užsakymą</Button>}
              {linkedVehicle && <Button variant="outline" size="sm" leftSection={<LinkIcon size={16} />} onClick={() => handleSelect(linkedVehicle.id)}>Rodyti susietą transportą</Button>}
              <Button variant="subtle" size="sm" loading={refreshing} leftSection={<ArrowsClockwise size={16} />} onClick={() => {
                setRefreshing(true);
                window.setTimeout(() => {
                  setRefreshing(false);
                  notifications.show({ message: `Užklausti turimi duomenys. Naujausias ${selected._type === 'Vilkikas' ? '„e. transporto“' : '„Schmitz“'} matavimas: ${selected.tracking.lastMeasurementTime ? String(selected.tracking.lastMeasurementTime).replace('T', ' ').slice(0, 16) : 'nėra'}`, color: 'blue' });
                }, 800);
              }}>Atnaujinti</Button>
            </Stack>
          </Stack>
        )}
      </Drawer>
    </Box>
  );
}
