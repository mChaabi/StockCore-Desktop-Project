create sequence if not exists ids;
create table if not exists categories (
 id bigint primary key, name varchar_ignorecase(100) unique not null, description varchar(2000)
);
create table if not exists products (
 id bigint primary key, category_id bigint references categories(id) not null,
 name varchar(120) not null, sku varchar_ignorecase(60) unique not null,
 price decimal(12,2) not null check(price>=0), description varchar(2000),
 image_url varchar(2048), active boolean not null
);
create table if not exists variants (
 id bigint primary key, product_id bigint references products(id) not null,
 size_label varchar_ignorecase(50) not null, color varchar_ignorecase(50) not null,
 hex varchar(7) not null, stock int default 0 not null check(stock>=0),
 unique(product_id,size_label,color)
);
create table if not exists sales (
 id bigint primary key, created timestamp default current_timestamp, payment varchar(10) not null,
 total decimal(20,2) default 0 not null
);
create table if not exists sale_lines (
 sale_id bigint references sales(id), variant_id bigint references variants(id),
 label varchar(400), price decimal(12,2), qty int check(qty>0), primary key(sale_id,variant_id)
);
create table if not exists movements (
 id bigint primary key, variant_id bigint references variants(id) not null,
 created timestamp default current_timestamp, delta int not null check(delta<>0),
 balance int not null, reason varchar(200) not null, sale_id bigint references sales(id)
);

create table if not exists app_users (
                                         id bigint primary key, username varchar_ignorecase(50) unique not null,
    password varchar(100) not null, role varchar(10) not null
    );

alter table sales add column if not exists sold_by varchar(50);
alter table sales add column if not exists paid_by varchar(50);
alter table sales add column if not exists paid_at timestamp;
alter table sales add column if not exists closed_by varchar(50);
alter table sales add column if not exists closed_at timestamp;
alter table movements add column if not exists username varchar(50);
update app_users set role='OWNER' where role='ADMIN';
update app_users set role='EMPLOYEE' where role='CASHIER';

alter table sale_lines add column if not exists list_price decimal(12,2);

alter table sales add column if not exists client_name varchar(100);
alter table sales add column if not exists client_phone varchar(30);
create table if not exists sale_payments (
                                             id bigint primary key, sale_id bigint not null, amount decimal(20,2) not null,
    username varchar(50), created timestamp default current_timestamp
    );

create table if not exists expenses (
                                        id bigint primary key, person varchar(100) not null, direction varchar(3) not null,
    amount decimal(12,2) not null, reason varchar(200) not null,
    recorded_by varchar(50), created timestamp default current_timestamp,
    cancelled_by varchar(50)
    );