import React from "react";
import {Link} from "react-router";
import {Add, Back, Header, Status, Table} from "./shared";

export function Towers({rows}) {
  return <><Header title="Quản lý đài radar"><Add>Thêm đài</Add></Header>
    <Table headers={["Mã", "Đài radar", "Số tủ"]} rows={rows} empty="Chưa có đài radar.">
      {t => <><td>{t.id}</td><td><Link to={t.id + "/"}>{t.name}</Link></td><td>{t.total}</td></>}
    </Table></>;
}

export function Tower({name, rows}) {
  return <><Back href="/towers/">Danh sách đài</Back>
    <Header title={name}><Add href="cabinets/new/">Thêm tủ</Add></Header>
    <div className="tools"><Link to="edit/">Đổi tên đài</Link><Link to="delete/">Xóa đài</Link></div>
    <Table headers={["Thứ tự", "Tủ thiết bị", "Số vị trí", "Hoạt động", "Hỏng", "Khác", "Trống"]} rows={rows} empty="Chưa có tủ thiết bị.">
      {c => <><td>{c.display_order}</td><td><Link to={`/cabinets/${c.id}/`}>{c.name}</Link></td>
        <td>{c.capacity}</td><td>{c.working}</td><td>{c.broken}</td><td>{c.other}</td><td>{c.empty}</td></>}
    </Table></>;
}

function SlotActions({slot, spare}) {
  const base = `/slots/${slot.id}/`;
  if (!slot.block) return <><Link to={base + "create-block/"}>Ghi nhận mới</Link>{spare && <Link to={base + "install/"}>Lắp từ kho</Link>}</>;
  return <><Link to={`/blocks/${slot.block.id}/edit/`}>Sửa khối</Link><Link to={base + "remove/"}>Tháo</Link>
    {spare && <Link to={base + "replace/"}>Thay</Link>}
    {slot.block.status.classification === "WORKING" && <Link to={base + "transfer/"}>Chuyển</Link>}</>;
}

export function Cabinet({name, towerId, towerName, rows, spare}) {
  return <><Back href={`/towers/${towerId}/`}>{towerName}</Back><Header title={name}/>
    <div className="tools"><Link to="edit/">Đổi tên tủ</Link><Link to="resize/">Đổi số vị trí</Link>
      <Link to="transfer/">Chuyển tủ</Link><Link to="delete/">Xóa tủ</Link></div>
    {!spare && <p>Kho chưa có khối hoạt động để lắp hoặc thay.</p>}
    <Table headers={["Vị trí", "Khối", "Trạng thái", "Thao tác"]} rows={rows} empty="Chưa có vị trí.">
      {s => <><td>{s.position}</td><td>{s.block?.name ?? "Trống"}</td>
        <td>{s.block ? <Status status={s.block.status}/> : "—"}</td><td><SlotActions slot={s} spare={spare}/></td></>}
    </Table></>;
}
