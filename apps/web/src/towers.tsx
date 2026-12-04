import {Box, RadioTower, Server, SquareDashed} from "lucide-react";
import {useRef, useState} from "react";
import {Link} from "react-router";
import type {PageProps, Slot} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";
import {OperationDialog} from "./components/ui/dialog";
import {Add, FormLink, Header, Status, Table} from "./shared";

export function Towers({rows}: PageProps["towers"]) {
  return <><Header icon={RadioTower} title="Quản lý đài radar" description="Xem các đài và số tủ thiết bị đang được quản lý."><Add>Thêm đài radar</Add></Header>
    <Table headers={["Mã đài", "Tên đài radar", "Số tủ", "Thao tác"]} widths={[11, 31, 12, 46]} rows={rows} empty="Chưa có đài radar.">
      {tower => <><td>#{String(tower.id).padStart(3, "0")}</td><td><IconLabel icon={RadioTower}>{tower.name}</IconLabel></td><td>{tower.total}</td>
        <td><div className="row-actions">
          <Button asChild variant="outline"><Link to={tower.id + "/"} aria-label={`Xem ${tower.name}`}>Xem</Link></Button>
          <FormLink to={tower.id + "/edit/"}>Chỉnh sửa</FormLink>
          <FormLink to={tower.id + "/delete/"}>Xóa</FormLink>
        </div></td></>}
    </Table></>;
}

export function Tower({name, rows}: PageProps["tower"]) {
  return <><Header icon={RadioTower} title={name} description="Các tủ được hiển thị theo thứ tự vật lý."><div className="page-actions">
    <FormLink to="edit/">Chỉnh sửa đài</FormLink><Add href="cabinets/new/">Thêm tủ</Add>
  </div></Header>
    <Table headers={["Thứ tự", "Tên tủ", "Sức chứa", "Hoạt động", "Hỏng", "Khác", "Trống", "Thao tác"]}
      widths={[7, 16, 9, 9, 7, 7, 7, 38]} rows={rows} empty="Chưa có tủ thiết bị.">
      {cabinet => <><td>{String(cabinet.display_order).padStart(2, "0")}</td><td><IconLabel icon={Server}>{cabinet.name}</IconLabel></td>
        <td>{cabinet.capacity}</td><td>{cabinet.working}</td><td>{cabinet.broken}</td><td>{cabinet.other}</td><td>{cabinet.empty}</td>
        <td><div className="row-actions">
          <Button asChild><Link to={`/cabinets/${cabinet.id}/`} aria-label={`Xem vị trí ${cabinet.name}`}>Xem vị trí</Link></Button>
          <FormLink to={`/cabinets/${cabinet.id}/transfer/`}>Chuyển tủ</FormLink>
          <FormLink to={`/cabinets/${cabinet.id}/delete/`}>Xóa</FormLink>
        </div></td></>}
    </Table></>;
}

function SlotActions({slot}: {slot: Slot}) {
  const base = `/slots/${slot.id}/`;
  if (!slot.block) return <><FormLink to={base + "install/"}>Lắp từ kho</FormLink>
    <FormLink to={base + "create-block/"} variant="secondary">Thêm khối mới</FormLink></>;
  const working = slot.block.status.classification === "WORKING";
  return <>
    {working && <FormLink to={base + "transfer/"}>Chuyển khối</FormLink>}
    <FormLink to={base + "replace/"} variant={working ? "outline" : "secondary"}>Thay thế</FormLink>
    <FormLink to={base + "remove/"}>Tháo về kho</FormLink>
    {!working && <FormLink to={`/blocks/${slot.block.id}/edit/`}>Chỉnh sửa</FormLink>}
  </>;
}

export function Cabinet({name, rows, returnedBlock, replacedSlot}: PageProps["cabinet"] & {returnedBlock?: number; replacedSlot?: number}) {
  const counts = {WORKING: 0, BROKEN: 0, OTHER: 0, EMPTY: 0};
  for (const slot of rows) counts[slot.block?.status.classification ?? "EMPTY"]++;
  const metrics = [["Sức chứa", rows.length], ["Hoạt động", counts.WORKING], ["Hỏng", counts.BROKEN],
    ["Khác", counts.OTHER], ["Trống", counts.EMPTY]] as const;
  const replacedPosition = rows.find(slot => slot.id === replacedSlot)?.position;
  const [showActions, setShowActions] = useState(false);
  const actionTrigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setShowActions(false);
    requestAnimationFrame(() => actionTrigger.current?.focus());
  };
  return <><Header icon={Server} title={name} description="Danh sách vị trí vật lý theo thứ tự, gồm cả vị trí đang trống.">
    <div className="page-actions">
      <FormLink to="resize/">Đổi sức chứa</FormLink>
      <Button ref={actionTrigger} variant="outline" onClick={() => setShowActions(true)}>Thao tác tủ</Button>
      {returnedBlock && <Button asChild><Link to={`/blocks/?location=storage&q=${returnedBlock}`}>Kiểm tra khối về kho</Link></Button>}
    </div>
  </Header>
    {returnedBlock && <div role="status" className="notice replacement-notice">
      <strong>{replacedPosition ? `Đã thay khối tại vị trí ${String(replacedPosition).padStart(2, "0")}` : "Đã thay khối"}</strong>
      <p>Khối mới đã vào tủ. Khối đã tháo được đưa về kho và giữ nguyên trạng thái.</p>
    </div>}
    {showActions && <OperationDialog icon={Server} destructive={false} title={`Thao tác với ${name}`} description="" saving={false} close={close} width="compact">
      <div className="cabinet-actions">
        <FormLink to="edit/">Chỉnh sửa tủ</FormLink>
        <FormLink to="transfer/">Chuyển tủ</FormLink>
        <FormLink to="delete/" variant="destructive">Xóa tủ</FormLink>
        <Button variant="outline" onClick={close}>Đóng</Button>
      </div>
    </OperationDialog>}
    <div className="cards">{metrics.map(([label, value]) => <article key={label}>{label}<strong>{value}</strong></article>)}</div>
    <Table headers={["Vị trí", "Tên khối", "Mã khối", "Trạng thái", "Thao tác"]}
      widths={[9, 22, 8, 15, 46]} rows={rows} empty="Chưa có vị trí.">
      {slot => <><td><IconLabel icon={SquareDashed}>Vị trí {String(slot.position).padStart(2, "0")}</IconLabel></td>
        <td>{slot.block ? <FormLink to={`/blocks/${slot.block.id}/edit/`} variant="link"><IconLabel icon={Box}>{slot.block.name}</IconLabel></FormLink> : "—"}</td>
        <td>{slot.block ? `#${slot.block.id}` : "—"}</td>
        <td>{slot.block ? <Status status={slot.block.status}/> : <span className="status-pill other">Trống</span>}</td>
        <td><div className="row-actions"><SlotActions slot={slot}/></div></td></>}
    </Table></>;
}
