import React from "react";
import {Add, Header, Status, Table} from "./shared";

function StatusTable({rows, editable = false}) {
  const headers = ["Trạng thái", "Phân loại", "Số khối"];
  if (editable) headers.push("Thao tác");
  return <Table headers={headers} rows={rows} empty="Chưa có trạng thái.">{s => <>
    <td><Status status={s}/>{editable && s.isDefault && " (mặc định)"}</td>
    <td>{s.label}</td><td>{s.total}</td>
    {editable && <td><a href={s.id + "/edit/"}>Sửa</a>{!s.isDefault && <a href={s.id + "/delete/"}>Xóa</a>}</td>}
  </>}</Table>;
}

export function Dashboard({towers, counts, statuses}) {
  const metrics = [["Đài radar", towers], ["Tổng số khối", counts.total], ["Hoạt động", counts.working],
    ["Hỏng", counts.broken], ["Khác", counts.other]];
  return <><Header title="Tổng quan"/><div className="cards">{metrics.map(([label, count]) =>
    <article key={label}>{label}<strong>{count}</strong></article>)}</div>
    <h2>Phân bố theo trạng thái</h2><StatusTable rows={statuses}/></>;
}

export function Statuses({rows}) {
  return <><Header title="Quản lý trạng thái"><Add>Thêm trạng thái</Add></Header>
    <StatusTable rows={rows} editable/></>;
}

export function Inventory({rows, location, q, status, statuses}) {
  return <><Header title="Quản lý khối"><Add>Thêm khối</Add></Header>
    <form className="tools" method="get">
      <input aria-label="Tìm khối" name="q" placeholder="Tìm theo tên hoặc mã" defaultValue={q}/>
      <select aria-label="Vị trí" name="location" defaultValue={location}>
        <option value="storage">Trong kho</option><option value="installed">Đang lắp</option><option value="all">Tất cả vị trí</option>
      </select>
      <select aria-label="Trạng thái" name="status" defaultValue={status}>
        <option value="">Mọi trạng thái</option>{statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select><button>Lọc</button>
    </form>
    <Table headers={["Mã", "Tên khối", "Trạng thái", "Vị trí", "Thao tác"]} rows={rows} empty="Không tìm thấy khối.">
      {b => <><td>{b.id}</td><td>{b.name}</td><td><Status status={b.status}/></td>
        <td>{b.cabinetId ? <a href={`/cabinets/${b.cabinetId}/`}>{b.location}</a> : "Kho trung tâm"}</td>
        <td><a href={b.id + "/edit/"}>Sửa</a>{!b.cabinetId && <a href={b.id + "/delete/"}>Xóa</a>}</td></>}
    </Table></>;
}
