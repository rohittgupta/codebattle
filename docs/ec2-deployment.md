# CodeBattle — EC2 Deployment Guide

## Step 1: Launch EC2 Instance

### AWS Console Settings:
- **AMI:** Ubuntu 22.04 LTS (64-bit)
- **Instance Type:** t3.medium (2 vCPU, 4GB RAM) — minimum
- **Storage:** 30 GB gp3
- **Key Pair:** Create new → download `.pem` file
- **Security Group Rules:**

| Type   | Port | Source      | Description         |
|--------|------|-------------|---------------------|
| SSH    | 22   | My IP       | SSH access          |
| HTTP   | 80   | 0.0.0.0/0  | Web traffic         |
| Custom | 5000 | 0.0.0.0/0  | API (optional/debug)|

---

## Step 2: Connect to EC2

```bash
# Make key file secure
chmod 400 codebattle.pem

# SSH into instance
ssh -i "codebattle.pem" ubuntu@YOUR_EC2_PUBLIC_IP