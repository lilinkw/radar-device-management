import {useRef, useState} from "react";
import type {Block, Field, SlotLocation} from "./api";
import {Box, ChevronDown} from "lucide-react";
import {Button} from "./components/ui/button";
import {OperationDialog} from "./components/ui/dialog";
import {Status} from "./shared";

type PositionedSlot = SlotLocation & {block: Block | null};

function errorProps(field: Field) {
  return {"aria-invalid": field.errors.length > 0 || undefined,
    "aria-describedby": field.errors.length ? `id_${field.name}_errors` : undefined};
}

export function SlotSummary({slot, label, showBlock = false}: {slot: PositionedSlot; label: string; showBlock?: boolean}) {
  return <div className="field-summary"><small>{label}</small>
    {showBlock && slot.block && slot.block.name + " · "}{slot.towerName} / {slot.cabinetName} / {String(slot.position).padStart(2, "0")}
  </div>;
}

export function SpareField({field, spares, outgoing, position, onSelect}: {
  field: Field; spares: Block[]; outgoing?: Block | null; position?: string; onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(typeof field.value === "string" ? field.value : "");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const candidate = spares.find(block => String(block.id) === selected);
  const visible = spares.filter(block => `${block.name} #${block.id}`.toLocaleLowerCase("vi")
    .includes(query.trim().toLocaleLowerCase("vi")));
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  return <>
    {outgoing && <dl className="comparison">
      <div><dt>Về kho</dt><dd>{outgoing.name} · #{outgoing.id}</dd><dd><Status status={outgoing.status}/></dd></div>
      <div><dt>Vào vị trí {position}</dt>{candidate
        ? <><dd>{candidate.name} · #{candidate.id}</dd><dd><Status status={candidate.status}/></dd></>
        : <dd>Chưa chọn khối</dd>}</div>
    </dl>}
    <label id="block-picker-label" htmlFor="id_block">{outgoing ? "Khối thay thế trong kho" : "Khối trong kho"} *</label>
    <input type="hidden" name="block" value={selected}/>
    <Button ref={trigger} id="id_block" type="button" variant="outline" className="picker-trigger"
      disabled={!spares.length} aria-haspopup="dialog" aria-labelledby="block-picker-label block-picker-value" {...errorProps(field)} onClick={() => { setQuery(""); setOpen(true); }}>
      <span id="block-picker-value">{candidate ? `${candidate.name} · #${candidate.id}` : selected ? `Khối #${selected} không còn đủ điều kiện` : "Chọn khối"}</span>
      <ChevronDown size={14} aria-hidden="true"/>
    </Button>
    {open && <OperationDialog icon={Box} destructive={false} title="Chọn khối hoạt động trong kho" description="" saving={false} close={close}>
      <div className="picker-body">
        <div className="field"><label htmlFor="spare-query">Tìm khối theo mã hoặc tên</label>
          <input id="spare-query" type="search" value={query} onChange={event => setQuery(event.target.value)}/></div>
        <ul className="picker-results">{visible.map(block => <li key={block.id}>
          <Status status={block.status}/><span>{block.name} · #{block.id}</span>
          <Button type="button" aria-label={`Chọn ${block.name} · #${block.id}`} onClick={() => {
            const id = String(block.id);
            setSelected(id);
            onSelect(id);
            close();
          }}>Chọn</Button>
        </li>)}</ul>
        {!visible.length && <p role="status">Không tìm thấy khối phù hợp.</p>}
        <div className="editor-footer"><Button type="button" variant="outline" onClick={close}>Đóng</Button></div>
      </div>
    </OperationDialog>}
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
    <label htmlFor="destination-tower">Đài đích *</label>
    <select id="destination-tower" value={tower} required onChange={event => {
      setTower(event.target.value);
      setCabinet("");
      setPosition("");
    }}>
      <option value="">Chọn đài</option>
      {[...towers].map(([id, name]) => <option key={id} value={id}>{name}{[...towers.values()].filter(label => label === name).length > 1 && ` (#${id})`}</option>)}
    </select>
    <label htmlFor="destination-cabinet">Tủ đích *</label>
    <select id="destination-cabinet" value={cabinet} disabled={!tower} required onChange={event => {
      setCabinet(event.target.value);
      setPosition("");
    }}>
      <option value="">Chọn tủ</option>
      {[...cabinets].map(([id, name]) => <option key={id} value={id}>{name}{[...cabinets.values()].filter(label => label === name).length > 1 && ` (#${id})`}</option>)}
    </select>
    <label htmlFor="id_destination">Vị trí đích trống *</label>
    <select id="id_destination" name="destination" value={position} disabled={!cabinet} required {...errorProps(field)}
      onChange={event => setPosition(event.target.value)}>
      <option value="">Chọn vị trí</option>
      {positions.map(slot => <option key={slot.id} value={slot.id}>{String(slot.position).padStart(2, "0")}</option>)}
    </select>
    {!destinations.length && <p className="muted">Không có vị trí trống để chuyển khối.</p>}
  </>;
}
