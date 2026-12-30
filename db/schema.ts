import {sqliteTable,text,integer,index,uniqueIndex} from 'drizzle-orm/sqlite-core'
export const work=sqliteTable('work',{
 id:integer('id').primaryKey({autoIncrement:true}),
 owner:text('owner').notNull(),
 request:text('request').notNull(),
 revision:integer('revision').notNull().default(1),
 record:text('record').notNull()
},t=>[index('resident_index').on(t.owner,t.id),uniqueIndex('submission').on(t.owner,t.request)])
export const staff=sqliteTable('staff',{
 uid:text('uid').primaryKey(),email:text('email').notNull(),approved:integer('approved').notNull().default(0)
})
export const preferences=sqliteTable('preferences',{
 uid:text('uid').primaryKey(),lang:text('lang').notNull(),voice:text('voice').notNull()
})
export const residents=sqliteTable('residents',{
 uid:text('uid').primaryKey(),email:text('email').notNull(),method:text('method').notNull(),
 code:text('code').notNull().unique(),requested:integer('requested').notNull(),state:text('state').notNull(),
 reviewed:integer('reviewed'),reviewer:text('reviewer')
})
