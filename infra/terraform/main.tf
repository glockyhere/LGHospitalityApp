terraform {
  required_version = ">= 1.7"
  required_providers {
    aws        = { source = "hashicorp/aws", version = "~> 5.65" }
    cloudflare = { source = "cloudflare/cloudflare", version = "~> 4.40" }
    stripe     = { source = "lukasaron/stripe", version = "~> 1.9" }
  }
  backend "s3" {
    bucket         = "procentric-cloud-tfstate"
    key            = "procentric-cloud/prod/terraform.tfstate"
    region         = "eu-west-3"
    dynamodb_table = "procentric-cloud-tflock"
    encrypt        = true
  }
}

variable "region" { default = "eu-west-3" }
variable "epk_signing_authority" { default = "procentric-cloud-2024" }

resource "aws_s3_bucket" "epk_artifacts" {
  bucket = "procentric-epk-artifacts-${var.region}"
}

resource "aws_s3_bucket" "ipk_bundles" {
  bucket = "procentric-ipk-bundles-${var.region}"
}

resource "aws_s3_bucket" "ftg_tll_configs" {
  bucket = "procentric-ftg-tll-${var.region}"
}

resource "aws_kms_key" "proidiom_kek" {
  description             = "Pro:Idiom CAS key-wrapping KEK (per-region)"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  multi_region            = true
}

resource "aws_rds_cluster" "orchestrator_pg" {
  cluster_identifier      = "procentric-orchestrator-${var.region}"
  engine                  = "aurora-postgresql"
  engine_version          = "16.4"
  database_name           = "procentric"
  master_username         = "procentric"
  manage_master_user_password = true
  backup_retention_period = 14
  storage_encrypted       = true
}

resource "aws_elasticache_replication_group" "ota_redis" {
  replication_group_id = "procentric-ota-${var.region}"
  description          = "BullMQ queue for OTA campaign dispatch"
  node_type            = "cache.r7g.large"
  num_node_groups      = 1
  replicas_per_node_group = 1
  engine_version       = "7.1"
}

resource "cloudflare_worker_script" "edge_cache" {
  name    = "procentric-edge-cache"
  content = file("${path.module}/../../apps/edge-cache/dist/index.js")
}

resource "cloudflare_r2_bucket" "epk" { name = "procentric-epk-artifacts" }
resource "cloudflare_r2_bucket" "ipk" { name = "procentric-ipk-bundles" }
resource "cloudflare_r2_bucket" "ftg" { name = "procentric-ftg-tll-configs" }
