// Only import from tests. Production hosts grant these capabilities after authentication.
export function seedSales(api, db) {
  db.exec("DELETE FROM sales_events; DELETE FROM sales_orders; DELETE FROM customers; DELETE FROM prices;");
  for (const tenant of ['a', 'b']) {
    for (const [role, actor] of [['author', 'maker'], ['approver', 'checker']]) {
      api.grant({ token: tenant + '-' + role, tenant, actor, write: false, salesRole: role });
    }
    db.prepare('INSERT INTO customers VALUES(?,?,?)').run(tenant, '1', tenant === 'a' ? 'An' : 'Bình');
    for (const [id, price, quantity, name] of [[101, 12000, 9, 'Táo'], [102, 20000, 6, 'Bưởi']]) {
      db.prepare('INSERT OR REPLACE INTO products(tenant,id,name,quantity) VALUES (?,?,?,?)')
        .run(tenant, id, name, quantity);
      db.prepare('INSERT INTO prices VALUES(?,?,?)').run(tenant, id, price);
    }
  }
}
