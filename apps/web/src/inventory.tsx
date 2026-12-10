import {ArrowRight, Box, CircleAlert, CircleCheck, CircleMinus, Layers, RadioTower, Search, Tags} from "lucide-react";
import {useEffect, useRef} from "react";
import {Form, Link, useNavigation, useSubmit} from "react-router";
import type {PageProps} from "./api";
import {IconLabel} from "./components/ui/icon-label";
import {Button} from "./components/ui/button";
import {Add, ColorSwatch, DataPanel, FormLink, Header, MetricCards, Notices, Status, Table} from "./shared";

export function Dashboard({towers, counts, statuses}: PageProps["dashboard"]) {
  const metrics = [
    ["Đài radar đang quản lý", towers, "plum", RadioTower], ["Tổng số khối", counts.total, "blue", Layers],
    ["Hoạt động", counts.working, "working", CircleCheck], ["Hỏng", counts.broken, "broken", CircleAlert],
    ["Khác", counts.other, "other", CircleMinus],
  ] as const;
  const workingEnd = counts.total ? counts.working / counts.total * 100 : 0;
  const brokenEnd = counts.total ? (counts.working + counts.broken) / counts.total * 100 : 0;
  const distribution = `conic-gradient(var(--working-accent) 0 ${workingEnd}%, var(--broken-accent) ${workingEnd}% ${brokenEnd}%, var(--other-accent) ${brokenEnd}% 100%)`;
  return <><header className="dashboard-hero">
    <div><h1 tabIndex={-1}>Tổng quan</h1><p>Số liệu kiểm kê của kho chung và tất cả vị trí đã lắp đặt.</p></div>
    <Button asChild variant="outline"><Link to="/blocks/">Mở kho khối <ArrowRight size={16} aria-hidden="true"/></Link></Button>
  </header><Notices/><MetricCards metrics={metrics}/>
    <DataPanel title="Phân bố theo trạng thái" icon={Layers}>
      <div className="status-distribution">
        <Table headers={["Trạng thái", "Số khối", "Phân loại"]} widths={[47, 23, 30]} rows={statuses} empty="Chưa có trạng thái.">
          {status => <><td><Status status={status}/></td><td>{status.total}</td><td>{status.label}</td></>}
        </Table>
        <div className="distribution-chart" aria-hidden="true">
          <div className="distribution-ring" style={{backgroundImage: distribution}}>
            <div><strong>{counts.total}</strong><small>Tổng số khối</small></div>
          </div>
        </div>
      </div>
    </DataPanel></>;
}

export function Statuses({rows}: PageProps["statuses"]) {
  return <><Header icon={Tags} tone="plum" title="Quản lý trạng thái" description="Cấu hình nhãn, phân loại và màu hiển thị của khối."><Add>Thêm trạng thái</Add></Header>
    <DataPanel title="Danh sách trạng thái">
      <Table headers={["Tên trạng thái", "Phân loại", "Màu hiển thị", "Số khối", "Thao tác"]}
        widths={[24, 17, 17, 10, 32]} rows={rows} empty="Chưa có trạng thái.">
        {status => <><td><Status status={status}/></td><td>{status.label}</td>
          <td><span className="status-color"><ColorSwatch color={status.color}/>{status.color.toUpperCase()}</span></td>
          <td>{status.total}</td><td><div className="row-actions">
            <FormLink to={status.id + "/edit/"}>Chỉnh sửa</FormLink>
            {status.isDefault ? <span className="status-pill" data-tone="other">Mặc định</span>
              : <FormLink to={status.id + "/delete/"} variant="danger">Xóa</FormLink>}
          </div></td></>}
      </Table>
    </DataPanel></>;
}

const locations = [["storage", "Trong kho"], ["installed", "Đã lắp đặt"], ["all", "Tất cả"]] as const;

export function Inventory({rows, location, q, status, statuses, hasStorage}: PageProps["inventory"]) {
  const submit = useSubmit();
  const navigating = useNavigation();
  const filtering = navigating.location?.pathname === "/blocks/" && navigating.formMethod?.toUpperCase() !== "POST";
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

  const emptyTitle = location === "storage" && !hasStorage ? "Chưa có khối trong kho"
    : q || status ? "Không tìm thấy khối phù hợp" : location === "installed" ? "Chưa có khối đang lắp" : "Chưa có khối";
  const empty = <div className="empty-state">
    <IconLabel icon={q || status ? Search : Box} heading>{emptyTitle}</IconLabel>
    {location === "storage" && !hasStorage ? <><p>Thêm một khối thiết bị mới hoặc tháo khối từ tủ về kho.</p><Add>Thêm khối</Add></>
      : (q || status || location !== "storage") && <Button asChild variant="outline"><Link to="/blocks/">Xóa bộ lọc</Link></Button>}
  </div>;
  return <><Header icon={Box} title="Quản lý khối" description="Tra cứu trạng thái và vị trí hiện tại của từng khối thiết bị."><Add>Thêm khối</Add></Header>
    <DataPanel title="Danh sách khối">
    <Form className="inventory-filters" method="get" onSubmit={event => {
      event.preventDefault();
      filter(event.currentTarget, location);
    }}>
      <div className="inventory-search"><Search size={17} aria-hidden="true"/>
        <input ref={searchField} aria-label="Tìm khối" name="q" type="search" placeholder="Tìm theo mã hoặc tên khối" defaultValue={q}
          onChange={event => {
            const form = event.currentTarget.form;
            clearTimeout(pending.current);
            if (form) pending.current = setTimeout(() => filter(form, location), 250);
          }}/>
      </div>
      <select aria-label="Trạng thái" name="status" value={status} onChange={event => {
        if (event.currentTarget.form) filter(event.currentTarget.form, location);
      }}>
        <option value="">Tất cả trạng thái</option>{statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      <div className="location-filters" role="group" aria-label="Vị trí hiện tại">
        {locations.map(([id, label]) => <Button key={id} name="location" value={id}
          type="submit" variant={id === location ? "secondary" : "outline"} aria-pressed={id === location}
          onClick={event => {
            event.preventDefault();
            if (event.currentTarget.form) filter(event.currentTarget.form, id);
          }}>{label}</Button>)}
      </div>
    </Form>
    <div aria-busy={filtering}>
    <Table headers={["Mã khối", "Tên khối", "Trạng thái", "Vị trí hiện tại", "Thao tác"]}
      widths={[12, 25, 23, 18, 22]} rows={rows} empty={empty}>
      {b => <><td>#{b.id}</td><td><IconLabel icon={Box}>{b.name}</IconLabel></td><td><Status status={b.status}/></td>
        <td>{b.cabinetId ? <Link to={`/cabinets/${b.cabinetId}/`}>{b.location}</Link> : "Trong kho"}</td>
        <td><div className="row-actions"><FormLink to={b.id + "/edit/"}>Chỉnh sửa</FormLink>
          {!b.cabinetId && <FormLink to={b.id + "/delete/"} variant="danger">Xóa</FormLink>}
        </div></td></>}
    </Table>
    </div>
    <div className="inventory-result" role="status">{filtering ? "Đang tải danh sách khối…" : `${rows.length} khối hiển thị`}</div>
    </DataPanel></>;
}
