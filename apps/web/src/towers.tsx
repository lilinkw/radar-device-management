import {ArrowRight, Box, CircleAlert, CircleCheck, CircleMinus, RadioTower, Server, SquareDashed} from "lucide-react";
import {useRef, useState} from "react";
import {Link} from "react-router";
import type {PageProps, Slot} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";
import {OperationDialog} from "./components/ui/dialog";
import {Add, DataPanel, EmptySlot, FormLink, Header, MetricCards, Status, Table} from "./shared";

export function Towers({rows}: PageProps["towers"]) {
  return <><Header icon={RadioTower} tone="plum" title="Quản lý đài radar" description="Xem các đài và số tủ thiết bị đang được quản lý."><Add>Thêm đài radar</Add></Header>
    <section className="tower-list" aria-label="Danh sách đài radar">
      {rows.length ? <ul className="tower-grid">{rows.map(tower => <li className="tower-card" key={tower.id}>
        <div className="tower-card-top">
          <span className="tower-card-icon" data-tone="plum"><RadioTower size={28} aria-hidden="true"/></span>
          <span className="tower-code">#{String(tower.id).padStart(3, "0")}</span>
        </div>
        <h2>{tower.name}</h2>
        <div className="tower-count">
          <Server size={18} aria-hidden="true"/><strong>{tower.total}</strong><span>tủ thiết bị</span>
        </div>
        <div className="tower-card-footer">
          <Button asChild variant="secondary"><Link className="tower-open" to={tower.id + "/"} aria-label={`Xem ${tower.name}`}>
            Xem chi tiết <ArrowRight size={16} aria-hidden="true"/>
          </Link></Button>
          <div className="tower-card-actions">
            <FormLink to={tower.id + "/edit/"}>Chỉnh sửa</FormLink>
            <FormLink to={tower.id + "/delete/"} variant="danger">Xóa</FormLink>
          </div>
        </div>
      </li>)}</ul> : <div className="panel empty-state">
        <IconLabel icon={RadioTower} tone="plum" heading>Chưa có đài radar</IconLabel>
        <Add>Thêm đài radar</Add>
      </div>}
    </section></>;
}

export function Tower({name, rows}: PageProps["tower"]) {
  return <><Header icon={RadioTower} tone="plum" title={name} description="Các tủ được hiển thị theo thứ tự vật lý."><div className="page-actions">
    <FormLink to="edit/">Chỉnh sửa đài</FormLink><Add href="cabinets/new/">Thêm tủ</Add>
  </div></Header>
    <DataPanel title="Tủ thiết bị">
    <Table headers={["Thứ tự", "Tên tủ", "Sức chứa", "Hoạt động", "Hỏng", "Khác", "Trống", "Thao tác"]}
      widths={[7, 16, 9, 9, 7, 7, 7, 38]} rows={rows} empty="Chưa có tủ thiết bị.">
      {cabinet => <><td>{String(cabinet.display_order).padStart(2, "0")}</td><td><IconLabel icon={Server}>{cabinet.name}</IconLabel></td>
        <td className="table-count" data-tone="blue">{cabinet.capacity}</td><td className="table-count" data-tone="working">{cabinet.working}</td>
        <td className="table-count" data-tone="broken">{cabinet.broken}</td><td className="table-count" data-tone="other">{cabinet.other}</td>
        <td className="table-count" data-tone="other">{cabinet.empty}</td>
        <td><div className="row-actions">
          <Button asChild><Link to={`/cabinets/${cabinet.id}/`} aria-label={`Xem vị trí ${cabinet.name}`}>Xem vị trí</Link></Button>
          <FormLink to={`/cabinets/${cabinet.id}/transfer/`}>Chuyển tủ</FormLink>
          <FormLink to={`/cabinets/${cabinet.id}/delete/`} variant="danger">Xóa</FormLink>
        </div></td></>}
    </Table></DataPanel></>;
}

function SlotActions({slot}: {slot: Slot}) {
  const base = `/slots/${slot.id}/`;
  if (!slot.block) return <><FormLink to={base + "install/"} variant="secondary">Lắp từ kho</FormLink>
    <FormLink to={base + "create-block/"}>Thêm khối mới</FormLink></>;
  const working = slot.block.status.classification === "WORKING";
  return <>
    {working && <FormLink to={base + "transfer/"} variant="secondary">Chuyển khối</FormLink>}
    <FormLink to={base + "replace/"} variant={working ? "outline" : "secondary"}>Thay thế</FormLink>
    <FormLink to={base + "remove/"}>Tháo về kho</FormLink>
    {!working && <FormLink to={`/blocks/${slot.block.id}/edit/`}>Chỉnh sửa</FormLink>}
  </>;
}

export function Cabinet({name, rows, returnedBlock, replacedSlot}: PageProps["cabinet"] & {returnedBlock?: number; replacedSlot?: number}) {
  const counts = {WORKING: 0, BROKEN: 0, OTHER: 0, EMPTY: 0};
  for (const slot of rows) counts[slot.block?.status.classification ?? "EMPTY"]++;
  const metrics = [
    ["Sức chứa", rows.length, "blue", Server], ["Hoạt động", counts.WORKING, "working", CircleCheck],
    ["Hỏng", counts.BROKEN, "broken", CircleAlert], ["Khác", counts.OTHER, "other", CircleMinus],
    ["Trống", counts.EMPTY, "other", SquareDashed],
  ] as const;
  const replacedPosition = rows.find(slot => slot.id === replacedSlot)?.position;
  const [showActions, setShowActions] = useState(false);
  const actionTrigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setShowActions(false);
    requestAnimationFrame(() => actionTrigger.current?.focus());
  };
  return <><Header icon={Server} tone="plum" title={name} description="Danh sách vị trí vật lý theo thứ tự, gồm cả vị trí đang trống.">
    <div className="page-actions">
      <FormLink to="resize/">Đổi sức chứa</FormLink>
      <Button ref={actionTrigger} variant="outline" onClick={() => setShowActions(true)}>Thao tác tủ</Button>
      {returnedBlock && <Button asChild><Link to={`/blocks/?location=storage&q=${returnedBlock}`}>Kiểm tra khối về kho</Link></Button>}
    </div>
  </Header>
    {returnedBlock && <div role="status" className="notice replacement-notice">
      <CircleCheck size={18} aria-hidden="true"/><div>
        <strong>{replacedPosition ? `Đã thay khối tại vị trí ${String(replacedPosition).padStart(2, "0")}` : "Đã thay khối"}</strong>
        <p>Khối mới đã vào tủ. Khối đã tháo được đưa về kho và giữ nguyên trạng thái.</p>
      </div>
    </div>}
    {showActions && <OperationDialog icon={Server} destructive={false} title={`Thao tác với ${name}`} description="" saving={false} close={close} width="compact">
      <div className="cabinet-actions">
        <FormLink to="edit/">Chỉnh sửa tủ</FormLink>
        <FormLink to="transfer/">Chuyển tủ</FormLink>
        <FormLink to="delete/" variant="danger">Xóa tủ</FormLink>
        <Button variant="outline" onClick={close}>Đóng</Button>
      </div>
    </OperationDialog>}
    <MetricCards metrics={metrics}/>
    <DataPanel title="Vị trí trong tủ">
    <Table headers={["Vị trí", "Tên khối", "Mã khối", "Trạng thái", "Thao tác"]}
      widths={[13, 21, 12, 15, 39]} rows={rows} empty="Chưa có vị trí."
      rowTone={slot => slot.block?.status.classification === "BROKEN" ? "broken" : undefined}>
      {slot => <><td><IconLabel icon={slot.block ? Box : SquareDashed}>Vị trí {String(slot.position).padStart(2, "0")}</IconLabel></td>
        <td>{slot.block ? <FormLink to={`/blocks/${slot.block.id}/edit/`} variant="link"><IconLabel icon={Box}>{slot.block.name}</IconLabel></FormLink> : "—"}</td>
        <td>{slot.block ? `#${slot.block.id}` : "—"}</td>
        <td>{slot.block ? <Status status={slot.block.status}/> : <EmptySlot/>}</td>
        <td><div className="row-actions"><SlotActions slot={slot}/></div></td></>}
    </Table></DataPanel></>;
}
