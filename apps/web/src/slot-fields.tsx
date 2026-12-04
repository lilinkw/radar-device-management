import {useState} from "react";
import type {Block, Field, SlotLocation} from "./api";
import {Status} from "./shared";

type PositionedSlot = SlotLocation & {block: Block | null};

function errorProps(field: Field) {
  return {"aria-invalid": field.errors.length > 0 || undefined,
    "aria-describedby": field.errors.length ? `id_${field.name}_errors` : undefined};
}

export function SlotSummary({slot}: {slot: PositionedSlot}) {
  return <p className="muted">{slot.towerName} / {slot.cabinetName} / Vị trí {String(slot.position).padStart(2, "0")}</p>;
}

export function SpareField({field, spares, outgoing}: {field: Field; spares: Block[]; outgoing?: Block | null}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(typeof field.value === "string" ? field.value : "");
  const candidate = spares.find(block => String(block.id) === selected);
  const visible = spares.filter(block => block === candidate ||
    `${block.id} ${block.name}`.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")));
  return <>
    <label htmlFor="spare-query">Tìm khối hoạt động trong kho</label>
    <input id="spare-query" type="search" value={query} placeholder="Tìm theo tên hoặc mã"
      onChange={event => setQuery(event.target.value)}/>
    <label htmlFor="id_block">{field.label}</label>
    <select id="id_block" name="block" value={selected} required {...errorProps(field)}
      onChange={event => setSelected(event.target.value)}>
      <option value="">Chọn khối</option>
      {selected && !candidate && <option value={selected} disabled>Khối #{selected} không còn đủ điều kiện</option>}
      {visible.map(block => <option key={block.id} value={block.id}>#{block.id} · {block.name}</option>)}
    </select>
    {visible.length === 0 && <p className="muted">{spares.length ? "Không tìm thấy khối phù hợp." : "Kho chưa có khối hoạt động."}</p>}
    {(outgoing || candidate) && <dl className="comparison">
      {outgoing && <div><dt>Về kho, giữ nguyên trạng thái</dt><dd>#{outgoing.id} · {outgoing.name} <Status status={outgoing.status}/></dd></div>}
      {candidate && <div><dt>Lắp vào vị trí trên</dt><dd>#{candidate.id} · {candidate.name} <Status status={candidate.status}/></dd></div>}
    </dl>}
  </>;
}

export function DestinationField({field, destinations}: {field: Field; destinations: SlotLocation[]}) {
  const initial = destinations.find(slot => String(slot.id) === field.value);
  const [tower, setTower] = useState(String(initial?.towerId ?? ""));
  const [cabinet, setCabinet] = useState(String(initial?.cabinetId ?? ""));
  const [position, setPosition] = useState(String(initial?.id ?? ""));
  const towers = new Map(destinations.map(slot => [slot.towerId, slot.towerName]));
  const towerSlots = destinations.filter(slot => String(slot.towerId) === tower);
  const cabinets = new Map(towerSlots.map(slot => [slot.cabinetId, slot.cabinetName]));
  const positions = towerSlots.filter(slot => String(slot.cabinetId) === cabinet);
  return <>
    <label htmlFor="destination-tower">Đài tiếp nhận</label>
    <select id="destination-tower" value={tower} required onChange={event => {
      setTower(event.target.value);
      setCabinet("");
      setPosition("");
    }}>
      <option value="">Chọn đài</option>
      {[...towers].map(([id, name]) => <option key={id} value={id}>{name} (#{id})</option>)}
    </select>
    <label htmlFor="destination-cabinet">Tủ tiếp nhận</label>
    <select id="destination-cabinet" value={cabinet} disabled={!tower} required onChange={event => {
      setCabinet(event.target.value);
      setPosition("");
    }}>
      <option value="">Chọn tủ</option>
      {[...cabinets].map(([id, name]) => <option key={id} value={id}>{name} (#{id})</option>)}
    </select>
    <label htmlFor="id_destination">{field.label}</label>
    <select id="id_destination" name="destination" value={position} disabled={!cabinet} required {...errorProps(field)}
      onChange={event => setPosition(event.target.value)}>
      <option value="">Chọn vị trí</option>
      {positions.map(slot => <option key={slot.id} value={slot.id}>{String(slot.position).padStart(2, "0")}</option>)}
    </select>
    {!destinations.length && <p className="muted">Không có vị trí trống để chuyển khối.</p>}
  </>;
}
