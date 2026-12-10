import {lazy, Suspense, useEffect} from "react";
import {Box, CalendarDays, ChevronRight, LayoutDashboard, Radar, RadioTower, Tags} from "lucide-react";
import {createRoot} from "react-dom/client";
import {
  createBrowserRouter, isRouteErrorResponse, Link, Outlet,
  useActionData, useLoaderData, useLocation, useMatches, useRouteError,
} from "react-router";
import {RouterProvider} from "react-router/dom";
import {loadPage, saveForm, type Page, type FormPage, type LoadedPage} from "./api";
import {Dashboard, Inventory, Statuses} from "./inventory";
import {Towers, Tower, Cabinet} from "./towers";
import {Event} from "./maintenance";
import {Editor} from "./form";
import {Button} from "./components/ui/button";
import {PageMessages} from "./shared";
import "./app.css";

const navigation = [
  ["", "Tổng quan", LayoutDashboard],
  ["blocks", "Quản lý khối", Box],
  ["towers", "Quản lý đài radar", RadioTower],
  ["maintenance", "Quản lý bảo trì", CalendarDays],
  ["statuses", "Quản lý trạng thái", Tags],
] as const;

const Calendar = lazy(async () => ({default: (await import("./calendar")).Maintenance}));

function Layout() {
  const section = useLocation().pathname.split("/")[1];
  const active = ["cabinets", "slots"].includes(section) ? "towers" : section;
  const label = navigation.find(([slug]) => slug === active)?.[1];
  const routes = useMatches();
  const loaded = routes.at(-1)?.loaderData as LoadedPage | undefined;
  const parent = loaded?.background ?? loaded?.page;
  const nested = parent?.screen === "cabinet" || parent?.screen === "tower";
  return <><a className="skip-link sr-only focus:not-sr-only" href="#main">Đến nội dung chính</a>
    <aside className="sidebar"><div className="identity">
      <span className="brand-mark"><Radar size={24} aria-hidden="true"/></span>
      <div><strong>Radar</strong><small>Thiết bị và bảo trì</small></div>
    </div>
    <nav aria-label="Điều hướng chính">{navigation.map(([slug, text, Icon]) =>
      <Link key={slug} to={slug ? "/" + slug + "/" : "/"} aria-current={active === slug ? "page" : undefined}>
        <Icon size={20} aria-hidden="true"/>{text}
      </Link>
    )}</nav>
    </aside><div className="workspace">
      <div className="topbar"><nav aria-label="Đường dẫn">
        {nested ? <Link to="/towers/">{label}</Link> : <span aria-current="page">{label}</span>}
        {parent?.screen === "cabinet" && <><ChevronRight size={13} aria-hidden="true"/>
          <Link to={`/towers/${parent.props.towerId}/`}>{parent.props.towerName}</Link></>}
        {nested && <><ChevronRight size={13} aria-hidden="true"/><span aria-current="page">{parent.props.name}</span></>}
      </nav></div>
      <main id="main" tabIndex={-1}><Outlet/></main>
    </div></>;
}

function PageBody({page, from, returnedBlock, replacedSlot}: {page: Exclude<Page, FormPage>; from?: string; returnedBlock?: number; replacedSlot?: number}) {
  switch (page.screen) {
    case "dashboard": return <Dashboard {...page.props}/>;
    case "inventory": return <Inventory {...page.props}/>;
    case "statuses": return <Statuses {...page.props}/>;
    case "towers": return <Towers {...page.props}/>;
    case "tower": return <Tower {...page.props}/>;
    case "cabinet": return <Cabinet {...page.props} returnedBlock={returnedBlock} replacedSlot={replacedSlot}/>;
    case "event": return <Event {...page.props} from={from}/>;
    case "maintenance": return <Suspense fallback={<Loading label="Đang tải lịch bảo trì…"/>}><Calendar/></Suspense>;
  }
}

function Screen() {
  const {page: loaded, background, from, restore, returnedBlock, replacedSlot} = useLoaderData<LoadedPage>();
  const submission = useActionData<FormPage>();
  const {pathname, search, state} = useLocation();
  const page = submission ?? loaded;
  useEffect(() => {
    const triggerPath = state?.restore ?? restore;
    if (!triggerPath || page.screen === "form") return;
    const triggers = document.querySelectorAll<HTMLElement>("[data-form-trigger]");
    const match = [...triggers].find(trigger => trigger.dataset.formTrigger === triggerPath);
    (match ?? document.querySelector<HTMLElement>("main h1"))?.focus();
  }, [page.screen, restore, state]);
  return <PageMessages.Provider value={returnedBlock ? [] : page.messages}>
    {background && background.screen !== "form" && <div inert><PageMessages.Provider value={[]}><PageBody page={background}/></PageMessages.Provider></div>}
    {page.screen === "form"
      ? <Editor key={pathname + (new URLSearchParams(search).get("mode") ?? "")}
          {...page.props} csrf={page.csrf} from={from} invalid={Boolean(submission)}/>
      : <PageBody key={pathname} page={page} from={from} returnedBlock={returnedBlock} replacedSlot={replacedSlot}/>}</PageMessages.Provider>;
}

function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <MissingRecord/>;
  return <section className="panel detail-panel route-message"><h1 tabIndex={-1}>Không thể xử lý yêu cầu</h1>
    <p role="alert">{isRouteErrorResponse(error) && error.status === 403
      ? "Phiên xác thực biểu mẫu đã hết hạn. Vui lòng tải lại."
      : error instanceof TypeError ? "Không thể kết nối với máy chủ."
      : error instanceof Error ? error.message : "Máy chủ không thể xử lý yêu cầu."}</p>
    <Button type="button" onClick={() => window.location.reload()}>Tải lại trang</Button></section>;
}

function MissingRecord() {
  const section = useLocation().pathname.split("/")[1];
  const destination = ["cabinets", "slots"].includes(section) ? "towers" : section;
  const item = navigation.find(([slug]) => slug === destination);
  return <section className="panel detail-panel route-message">
    <h1 tabIndex={-1}>Không tìm thấy bản ghi</h1>
    <p>Bản ghi có thể đã bị xóa hoặc đường dẫn đã thay đổi.</p>
    <Button asChild variant="outline"><Link to={item?.[0] ? `/${item[0]}/` : "/"}>
      {item?.[0] ? "Về danh sách" : "Về Tổng quan"}
    </Link></Button>
  </section>;
}

function Loading({label}: {label: string}) {
  return <section className="panel loading-panel" aria-busy="true">
    <p role="status">{label}</p><div className="skeleton-rows" aria-hidden="true"><span/><span/><span/></div>
  </section>;
}

function screen(path: string, form = false) {
  return {path, loader: loadPage, action: form ? saveForm : undefined, Component: Screen};
}

const forms = [
  "blocks/new", "blocks/:id/edit", "blocks/:id/delete",
  "towers/new", "towers/:id/edit", "towers/:id/delete", "towers/:id/cabinets/new",
  "cabinets/:id/edit", "cabinets/:id/resize", "cabinets/:id/transfer", "cabinets/:id/delete",
  "statuses/new", "statuses/:id/edit", "statuses/:id/delete",
  "maintenance/new", "maintenance/:id/edit", "maintenance/:id/status",
  ...["create-block", "install", "remove", "replace", "transfer"].map(action => "slots/:id/" + action),
];

const router = createBrowserRouter([{
  path: "/",
  Component: Layout,
  hydrateFallbackElement: <main className="initial-loading"><Loading label="Đang tải…"/></main>,
  children: [{
    ErrorBoundary: RouteError,
    children: [
      ...["/", "blocks", "towers", "towers/:id", "cabinets/:id", "statuses"].map(path => screen(path)),
      screen("maintenance"),
      screen("maintenance/:id"),
      ...forms.map(path => screen(path, true)),
      {path: "*", element: <MissingRecord/>},
    ],
  }],
}]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router}/>);
