-- PostgreSQL schema. Optional: the backend also creates these tables automatically.

CREATE TABLE IF NOT EXISTS assignment_logs (
	id SERIAL NOT NULL, 
	order_id VARCHAR(100), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	partner_id INTEGER, 
	hub_name VARCHAR(200), 
	error_status VARCHAR(80), 
	error_message VARCHAR(500), 
	request JSON, 
	result JSON, 
	PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS ix_assignment_logs_order_id ON assignment_logs (order_id);

CREATE TABLE IF NOT EXISTS audit_logs (
	id SERIAL NOT NULL, 
	entity_type VARCHAR(80), 
	action VARCHAR(40), 
	description VARCHAR(500), 
	changed_by VARCHAR(200), 
	changed_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS countries (
	id SERIAL NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	code VARCHAR(10) NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS order_types (
	id SERIAL NOT NULL, 
	order_type VARCHAR(200) NOT NULL, 
	sfdc_condition VARCHAR(200), 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (order_type)
);

CREATE TABLE IF NOT EXISTS parameter_definitions (
	id SERIAL NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	data_type VARCHAR(20), 
	use_as_filter BOOLEAN NOT NULL, 
	direction VARCHAR(20), 
	description TEXT, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS partners (
	id SERIAL NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	partner_type VARCHAR(80), 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS roles (
	id SERIAL NOT NULL, 
	name VARCHAR(80) NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	modified_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS service_types (
	id SERIAL NOT NULL, 
	product_type VARCHAR(200), 
	order_type VARCHAR(200), 
	service_type VARCHAR(200), 
	service_category VARCHAR(200), 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS users (
	id SERIAL NOT NULL, 
	username VARCHAR(200) NOT NULL, 
	name VARCHAR(200), 
	company_name VARCHAR(200), 
	password_hash VARCHAR(300), 
	enabled BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	reset_token VARCHAR(100), 
	reset_expires TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (username)
);

CREATE TABLE IF NOT EXISTS algorithm_profiles (
	id SERIAL NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	description TEXT, 
	order_type_id INTEGER NOT NULL, 
	active BOOLEAN NOT NULL, 
	is_default BOOLEAN NOT NULL, 
	running_version INTEGER, 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	FOREIGN KEY(order_type_id) REFERENCES order_types (id)
);

CREATE TABLE IF NOT EXISTS auth_sessions (
	token VARCHAR(100) NOT NULL, 
	user_id INTEGER NOT NULL, 
	expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	PRIMARY KEY (token), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS category_types (
	id SERIAL NOT NULL, 
	order_type_id INTEGER NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (order_type_id, name), 
	FOREIGN KEY(order_type_id) REFERENCES order_types (id)
);

CREATE TABLE IF NOT EXISTS hubs (
	id SERIAL NOT NULL, 
	partner_id INTEGER NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	address VARCHAR(400), 
	postal_code VARCHAR(20), 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(partner_id) REFERENCES partners (id), 
	UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS parameter_models (
	id SERIAL NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	definition_id INTEGER NOT NULL, 
	technology VARCHAR(50), 
	http_method VARCHAR(10), 
	module_url VARCHAR(500), 
	request_body_template TEXT, 
	response_body_template TEXT, 
	response_extract_path VARCHAR(300), 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	FOREIGN KEY(definition_id) REFERENCES parameter_definitions (id)
);

CREATE TABLE IF NOT EXISTS partner_order_mappings (
	id SERIAL NOT NULL, 
	partner_id INTEGER NOT NULL, 
	order_type_id INTEGER NOT NULL, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (partner_id, order_type_id), 
	FOREIGN KEY(partner_id) REFERENCES partners (id), 
	FOREIGN KEY(order_type_id) REFERENCES order_types (id)
);

CREATE TABLE IF NOT EXISTS service_classifications (
	id SERIAL NOT NULL, 
	order_type_id INTEGER NOT NULL, 
	classification_name VARCHAR(200) NOT NULL, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(order_type_id) REFERENCES order_types (id)
);

CREATE TABLE IF NOT EXISTS states (
	id SERIAL NOT NULL, 
	country_id INTEGER NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	code VARCHAR(10), 
	PRIMARY KEY (id), 
	FOREIGN KEY(country_id) REFERENCES countries (id)
);

CREATE TABLE IF NOT EXISTS user_roles (
	user_id INTEGER NOT NULL, 
	role_id INTEGER NOT NULL, 
	PRIMARY KEY (user_id, role_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(role_id) REFERENCES roles (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS warranty_entitlements (
	id SERIAL NOT NULL, 
	partner_id INTEGER NOT NULL, 
	entitlement_type VARCHAR(200) NOT NULL, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (partner_id, entitlement_type), 
	FOREIGN KEY(partner_id) REFERENCES partners (id)
);

CREATE TABLE IF NOT EXISTS cities (
	id SERIAL NOT NULL, 
	state_id INTEGER NOT NULL, 
	name VARCHAR(200) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(state_id) REFERENCES states (id)
);

CREATE TABLE IF NOT EXISTS hub_order_types (
	id SERIAL NOT NULL, 
	hub_id INTEGER NOT NULL, 
	mapping_id INTEGER NOT NULL, 
	min_capacity INTEGER, 
	max_capacity INTEGER, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (hub_id, mapping_id), 
	FOREIGN KEY(hub_id) REFERENCES hubs (id), 
	FOREIGN KEY(mapping_id) REFERENCES partner_order_mappings (id)
);

CREATE TABLE IF NOT EXISTS profile_parameters (
	id SERIAL NOT NULL, 
	profile_id INTEGER NOT NULL, 
	definition_id INTEGER NOT NULL, 
	model_id INTEGER, 
	weight FLOAT, 
	priority INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES algorithm_profiles (id), 
	FOREIGN KEY(definition_id) REFERENCES parameter_definitions (id), 
	FOREIGN KEY(model_id) REFERENCES parameter_models (id)
);

CREATE TABLE IF NOT EXISTS profile_versions (
	id SERIAL NOT NULL, 
	profile_id INTEGER NOT NULL, 
	version INTEGER NOT NULL, 
	snapshot JSON NOT NULL, 
	change_reason VARCHAR(500), 
	created_by VARCHAR(200), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (profile_id, version), 
	FOREIGN KEY(profile_id) REFERENCES algorithm_profiles (id)
);

CREATE TABLE IF NOT EXISTS service_categories (
	id SERIAL NOT NULL, 
	mapping_id INTEGER NOT NULL, 
	category_type_id INTEGER NOT NULL, 
	general_priority INTEGER, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (mapping_id, category_type_id), 
	FOREIGN KEY(mapping_id) REFERENCES partner_order_mappings (id), 
	FOREIGN KEY(category_type_id) REFERENCES category_types (id)
);

CREATE TABLE IF NOT EXISTS service_classification_mappings (
	id SERIAL NOT NULL, 
	mapping_id INTEGER NOT NULL, 
	classification_id INTEGER NOT NULL, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (mapping_id, classification_id), 
	FOREIGN KEY(mapping_id) REFERENCES partner_order_mappings (id), 
	FOREIGN KEY(classification_id) REFERENCES service_classifications (id)
);

CREATE TABLE IF NOT EXISTS postal_codes (
	id SERIAL NOT NULL, 
	city_id INTEGER NOT NULL, 
	zip_code VARCHAR(20) NOT NULL, 
	latitude FLOAT, 
	longitude FLOAT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(city_id) REFERENCES cities (id), 
	UNIQUE (zip_code)
);

CREATE TABLE IF NOT EXISTS hub_coverage (
	id SERIAL NOT NULL, 
	hub_id INTEGER NOT NULL, 
	postal_code_id INTEGER NOT NULL, 
	service_category_id INTEGER NOT NULL, 
	priority INTEGER, 
	active BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (hub_id, postal_code_id, service_category_id), 
	FOREIGN KEY(hub_id) REFERENCES hubs (id), 
	FOREIGN KEY(postal_code_id) REFERENCES postal_codes (id), 
	FOREIGN KEY(service_category_id) REFERENCES service_categories (id)
);

CREATE TABLE IF NOT EXISTS profile_use_conditions (
	id SERIAL NOT NULL, 
	profile_id INTEGER NOT NULL, 
	country_id INTEGER, 
	state_id INTEGER, 
	city_id INTEGER, 
	postal_code_id INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES algorithm_profiles (id), 
	FOREIGN KEY(country_id) REFERENCES countries (id), 
	FOREIGN KEY(state_id) REFERENCES states (id), 
	FOREIGN KEY(city_id) REFERENCES cities (id), 
	FOREIGN KEY(postal_code_id) REFERENCES postal_codes (id)
);
