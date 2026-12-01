import React from "react";
import {Add, Back, Header, Status, Table} from "./shared";

export function Towers({rows}) {
  return <><Header title="Quản lý đài radar"><Add>Thêm đài</Add></Header>
    <Table headers={["Mã", "Đài radar", "Số tủ"]} rows={rows} empty="Chưa có đài radar.">
      {t => <><td>{t.id}</td><td><a href={t.id + "/"}>{t.name}</a></td><td>{t.total}</td></>}
    </Table></>;
}

export function Tower({name, rows}) {
  return <><Back href="/towers/">Danh sách đài</Back>
    <Header title={name}><Add href="cabinets/new/">Thêm tủ</Add></Header>
    <div className="tools"><a href="edit/">Đổi tên đài</a><a href="delete/">Xóa đài</a></div>
    <Table headers={["Thứ tự", "Tủ thiết bị", "Số vị trí", "Hoạt động", "Hỏng", "Khác", "Trống"]} rows={rows} empty="Chưa có tủ thiết bị.">
      {c => <><td>{c.display_order}</td><td><a href={`/cabinets/${c.id}/`}>{c.name}</a></td>
        <td>{c.capacity}</td><td>{c.working}</td><td>{c.broken}</td><td>{c.other}</td><td>{c.empty}</td></>}
    </Table></>;
}

function SlotActions({slot, spare}) {
  const base = `/slots/${slot.id}/`;
  if (!slot.block) return <><a href={base + "create-block/"}>Ghi nhận mới</a>{spare && <a href={base + "install/"}>Lắp từ kho</a>}</>;
  return <><a href={`/blocks/${slot.block.id}/edit/`}>Sửa khối</a><a href={base + "remove/"}>Tháo</a>
    {spare && <a href={base + "replace/"}>Thay</a>}
    {slot.block.status.classification === "WORKING" && <a href={base + "transfer/"}>Chuyển</a>}</>;
}

export function Cabinet({name, towerId, towerName, rows, spare}) {
  return <><Back href={`/towers/${towerId}/`}>{towerName}</Back><Header title={name}/>
    <div className="tools"><a href="edit/">Đổi tên tủ</a><a href="resize/">Đổi số vị trí</a>
      <a href="transfer/">Chuyển tủ</a><a href="delete/">Xóa tủ</a></div>
    {!spare && <p>Kho chưa có khối hoạt động để lắp hoặc thay.</p>}
    <Table headers={["Vị trí", "Khối", "Trạng thái", "Thao tác"]} rows={rows} empty="Chưa có vị trí.">
      {s => <><td>{s.position}</td><td>{s.block?.name ?? "Trống"}</td>
        <td>{s.block ? <Status status={s.block.status}/> : "—"}</td><td><SlotActions slot={s} spare={spare}/></td></>}
    </Table></>;
}
