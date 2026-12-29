create table if not exists categories (
                                          id bigint primary key, name varchar(100) unique not null, description varchar(2000),
    shared boolean not null default false);
create table if not exists products (
                                        id bigint primary key, category_id bigint not null, name varchar(120) not null,
    sku varchar(60) not null, price decimal(12,2) not null check(price>=0),
    description varchar(2000), image_url varchar(2048), active boolean not null,
    store varchar(10) not null, unique(sku,store),
    foreign key (category_id) references categories(id));
create table if not exists variants (
                                        id bigint primary key, product_id bigint not null, size_label varchar(50) not null,
    color varchar(50) not null, hex varchar(7) not null, stock int not null default 0 check(stock>=0),
    unique(product_id,size_label,color), foreign key (product_id) references products(id));
create table if not exists sales (
                                     id bigint primary key, created timestamp default current_timestamp, payment varchar(10) not null,
    total decimal(20,2) not null default 0, sold_by varchar(50), paid_by varchar(50),
    paid_at timestamp null, closed_by varchar(50), closed_at timestamp null,
    client_name varchar(100), client_phone varchar(30), store varchar(10) not null);
create table if not exists sale_lines (
                                          sale_id bigint, variant_id bigint, label varchar(400), price decimal(12,2),
    qty int check(qty>0), list_price decimal(12,2), primary key(sale_id,variant_id),
    foreign key (sale_id) references sales(id), foreign key (variant_id) references variants(id));
create table if not exists movements (
                                         id bigint primary key, variant_id bigint not null, created timestamp default current_timestamp,
                                         delta int not null check(delta<>0), balance int not null, reason varchar(200) not null,
    sale_id bigint, username varchar(50),
    foreign key (variant_id) references variants(id), foreign key (sale_id) references sales(id));
create table if not exists sale_payments (
                                             id bigint primary key, sale_id bigint not null, amount decimal(20,2) not null,
    username varchar(50), created timestamp default current_timestamp);
create table if not exists app_users (
                                         id bigint primary key, username varchar(50) unique not null,
    password varchar(100) not null, role varchar(10) not null);
create table if not exists expenses (
                                        id bigint primary key, person varchar(100) not null, direction varchar(3) not null,
    amount decimal(12,2) not null, reason varchar(200) not null, recorded_by varchar(50),
    created timestamp default current_timestamp, cancelled_by varchar(50),
    store varchar(10) not null);