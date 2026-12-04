import {Box, LayoutDashboard, Tags} from "lucide-react";
import {useEffect, useRef} from "react";
import {Form, Link, useSubmit} from "react-router";
import type {PageProps} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";
import {Add, FormLink, Header, Status, Table} from "./shared";

export function Dashboard({towers, counts, statuses}: PageProps["dashboard"]) {
  const metrics = [["Đài radar đang quản lý", towers], ["Tổng số khối", counts.total], ["Hoạt động", counts.working],
    ["Hỏng", counts.broken], ["Khác", counts.other]] as const;
  return <><Header icon={LayoutDashboard} title="Tổng quan" description="Số liệu kiểm kê của kho chung và tất cả vị trí đã lắp đặt.">
    <Button asChild><Link to="/blocks/">Mở kho khối</Link></Button>
  </Header><div className="cards">{metrics.map(([label, count]) =>
    <article key={label}>{label}<strong>{count}</strong></article>)}</div>
    <h2>Phân bố theo trạng thái</h2>
    <Table headers={["Trạng thái", "Số khối", "Phân loại"]} widths={[37, 22, 41]} rows={statuses} empty="Chưa có trạng thái.">
      {status => <><td><Status status={status}/></td><td>{status.total}</td><td>{status.label}</td></>}
    </Table></>;
}

export function Statuses({rows}: PageProps["statuses"]) {
  return <><Header icon={Tags} title="Quản lý trạng thái" description="Cấu hình nhãn, phân loại và màu hiển thị của khối."><Add>Thêm trạng thái</Add></Header>
    <Table headers={["Tên trạng thái", "Phân loại", "Màu hiển thị", "Số khối", "Thao tác"]}
      widths={[24, 17, 18, 8, 33]} rows={rows} empty="Chưa có trạng thái.">
      {status => <><td><IconLabel icon={Tags}>{status.name}</IconLabel></td><td>{status.label}</td>
        <td><span className={`status-pill ${status.classification.toLowerCase()}`}>{status.color.toUpperCase()}</span></td>
        <td>{status.total}</td><td><div className="row-actions">
          {status.isDefault && <span className="status-pill other">Mặc định</span>}
          <FormLink to={status.id + "/edit/"}>Chỉnh sửa</FormLink>
          {!status.isDefault && <FormLink to={status.id + "/delete/"}>Xóa</FormLink>}
        </div></td></>}
    </Table></>;
}

const locations = [["storage", "Trong kho"], ["installed", "Đã lắp đặt"], ["all", "Tất cả"]] as const;

export function Inventory({rows, location, q, status, statuses, hasStorage}: PageProps["inventory"]) {
  const submit = useSubmit();
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const searchField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchField.current && document.activeElement !== searchField.current) searchField.current.value = q;
  }, [q]);
  useEffect(() => () => clearTimeout(pending.current), []);
  function filter(form: HTMLFormElement, nextLocation: string) {
    clearTimeout(pending.current);
    const values = new FormData(form);
    values.set("location", nextLocation);
    void submit(values, {method: "get", action: "/blocks/", replace: true, preventScrollReset: true});
  }

  return <><Header icon={Box} title="Quản lý khối" description="Tra cứu trạng thái và vị trí hiện tại của từng khối thiết bị."><Add>Thêm khối</Add></Header>
    <Form className="inventory-filters" method="get" onSubmit={event => {
      event.preventDefault();
      filter(event.currentTarget, location);
    }}>
      <input ref={searchField} aria-label="Tìm khối" name="q" type="search" placeholder="Tìm theo mã hoặc tên khối" defaultValue={q}
        onChange={event => {
          const form = event.currentTarget.form;
          clearTimeout(pending.current);
          if (form) pending.current = setTimeout(() => filter(form, location), 250);
        }}/>
      <select aria-label="Trạng thái" name="status" value={status} onChange={event => {
        if (event.currentTarget.form) filter(event.currentTarget.form, location);
      }}>
        <option value="">Tất cả trạng thái</option>{statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <div className="row-actions" role="group" aria-label="Vị trí hiện tại">
        {locations.map(([id, label]) => <Button key={id} name="location" value={id}
          type="submit" variant={id === location ? "secondary" : "outline"} aria-pressed={id === location}
          onClick={event => {
            event.preventDefault();
            if (event.currentTarget.form) filter(event.currentTarget.form, id);
          }}>{label}</Button>)}
      </div>
    </Form>
    <Table headers={["Mã khối", "Tên khối", "Trạng thái", "Vị trí hiện tại", "Thao tác"]}
      widths={[10, 20, 17, 26, 27]} rows={rows} empty={location === "storage" && !hasStorage ? "Chưa có khối trong kho."
      : q || status ? "Không tìm thấy khối phù hợp." : location === "installed" ? "Chưa có khối đang lắp." : "Chưa có khối."}>
      {b => <><td>#{b.id}</td><td><IconLabel icon={Box}>{b.name}</IconLabel></td><td><Status status={b.status}/></td>
        <td>{b.cabinetId ? <Link to={`/cabinets/${b.cabinetId}/`}>{b.location}</Link> : "Trong kho"}</td>
        <td><div className="row-actions"><FormLink to={b.id + "/edit/"}>Chỉnh sửa</FormLink>
          {!b.cabinetId && <FormLink to={b.id + "/delete/"} variant="secondary">Xóa</FormLink>}
        </div></td></>}
    </Table>
    <div className="inventory-result"><span role="status">{rows.length} khối hiển thị</span>
      {!rows.length && (q || status || location !== "storage") && <Link to="/blocks/">Xóa bộ lọc</Link>}
    </div></>;
}
