import React from "react";

export function Header({title, children}) {
  return <header><h1>{title}</h1>{children}</header>;
}

export function Add({href = "new/", children}) {
  return <a className="button" href={href}>{children}</a>;
}

export function Back({href, children}) {
  return <a className="back" href={href}>← {children}</a>;
}

export function Status({status}) {
  return <><span className="dot" style={{background: status.color}}/>{status.name}</>;
}

export function Table({headers, rows, empty, children}) {
  return <table>
    <thead><tr>{headers.map(header => <th scope="col" key={header}>{header}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map(row => <tr key={row.id}>{children(row)}</tr>) :
      <tr><td colSpan={headers.length}>{empty}</td></tr>}</tbody>
  </table>;
}
