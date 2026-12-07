import { session, db } from "@elements/app";

export interface Fixture {
  categoryId: string;
  proteinId: string;
  addOnsId: string;
  pastorId: string;
  asadaId: string;
  guacId: string;
  tacosId: string;
  horchataId: string;
  ownerId: string;
  staffId: string;
  ownerEmail: string;
  staffEmail: string;
}

/**
 * Makes a value for a unique column unique to this call. Test files run in
 * parallel against one database, and two open transactions inserting the same
 * key block each other.
 */
export function unique(value: string): string {
  let suffix = crypto.randomUUID().slice(0, 8);
  let at = value.indexOf("@");

  return at < 0 ? `${value}-${suffix}` : `${value.slice(0, at)}-${suffix}${value.slice(at)}`;
}

/** A tiny menu, two accounts, and a restaurant open all day, for tests. */
export function seedFixture(): Fixture {
  db.query`update hours set opensAt = '00:00', closesAt = '23:59', closed = false`;

  let one = (query: { firstOrThrow(): unknown }) => (query.firstOrThrow() as { id: string }).id;

  let categoryId = one(db.query`insert into categories (name, position) values ('Tacos', 1) returning id`);
  let proteinId = one(db.query`insert into optionGroups (name, kind, required, position) values ('Protein', 'one', true, 1) returning id`);
  let addOnsId = one(db.query`insert into optionGroups (name, kind, required, position) values ('Add-ons', 'many', false, 2) returning id`);
  let pastorId = one(db.query`insert into options (groupId, name, priceCents, position) values (${proteinId}, 'Al pastor', 0, 1) returning id`);
  let asadaId = one(db.query`insert into options (groupId, name, priceCents, position) values (${proteinId}, 'Carne asada', 100, 2) returning id`);
  let guacId = one(db.query`insert into options (groupId, name, priceCents, position) values (${addOnsId}, 'Guacamole', 225, 1) returning id`);
  let tacosId = one(db.query`
    insert into menuItems (categoryId, name, priceCents, optionGroupIds, position)
         values (${categoryId}, 'Street Tacos', 1050, ${JSON.stringify([proteinId, addOnsId])}::jsonb, 1)
    returning id
  `);
  let horchataId = one(db.query`insert into menuItems (categoryId, name, priceCents, position) values (${categoryId}, 'Horchata', 400, 2) returning id`);
  let ownerEmail = unique("o@test");
  let staffEmail = unique("s@test");
  let ownerId = one(db.query`insert into users (email, name, passwordHash, role) values (${ownerEmail}, 'Owner', crypt('pw', genSalt('bf', 4)), 'owner') returning id`);
  let staffId = one(db.query`insert into users (email, name, passwordHash, role) values (${staffEmail}, 'Staff', crypt('pw', genSalt('bf', 4)), 'staff') returning id`);

  return { categoryId, proteinId, addOnsId, pastorId, asadaId, guacId, tacosId, horchataId, ownerId, staffId, ownerEmail, staffEmail };
}

export function loginAs(userId: string, role: "staff" | "owner") {
  session.login({ userId, userName: role, role });
}
