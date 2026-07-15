<div align="center">
  <img src="Dreamcatcher_logo.png" alt="Dreamcatcher Logo" width="150" />
</div>

# Dreamcatcher Deployment Guide

*From idea to reality - set up your personal AI idea factory*

## Prerequisites

- Linux server (Ubuntu 20.04+ recommended)
- Docker and Docker Compose installed
- Domain name pointing to your server
- SSL certificate capability (Let's Encrypt works great)
- At least 2GB RAM and 10GB storage
- Internet connection for AI API calls

## Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/meistro57/Dreamcatcher.git
   cd dreamcatcher
   ```

2. **Set your domain**
   ```bash
   export DOMAIN="yourdomain.com"
   export SUBDOMAIN="dreamcatcher"
   export EMAIL="admin@yourdomain.com"
   ```

3. **Run deployment script**
   ```bash
   sudo ./deploy.sh
   ```
   This runs a production preflight (`scripts/preflight-production.sh`) and fails early if required secrets/keys are missing.

4. **Configure API keys**
   ```bash
   nano .env
   # Add at least one of ANTHROPIC_API_KEY, OPENAI_API_KEY, OPENROUTER_API_KEY
   ```

5. **Start the system**
   ```bash
   sudo systemctl start dreamcatcher
   ```

Your Dreamcatcher will be available at `https://dreamcatcher.yourdomain.com`

## Manual Setup

### 1. Environment Configuration

Create a `.env` file with your settings:

```bash
# Domain Configuration
DOMAIN=yourdomain.com
SUBDOMAIN=dreamcatcher
FULL_DOMAIN=dreamcatcher.yourdomain.com
SSL_EMAIL=admin@yourdomain.com

# AI API Keys
ANTHROPIC_API_KEY=your_claude_api_key_here
OPENAI_API_KEY=your_openai_api_key_here
OPENROUTER_API_KEY=your_openrouter_api_key_here
DEFAULT_AI_MODEL=claude-3-haiku

# Database
DB_PASSWORD=your_secure_password_here

# Security
SECRET_KEY=your_secret_key_here
ENVIRONMENT=production
FORCE_HTTPS=true
CORS_ORIGINS=["https://dreamcatcher.yourdomain.com"]

# Optional: ComfyUI Integration
COMFY_API_URL=http://localhost:8188
COMFYUI_ENABLED=true
```

`DEFAULT_AI_MODEL` can be any model visible in `Settings -> System -> Default AI Model`, including `openrouter/*` models when `OPENROUTER_API_KEY` is configured.

Or start from the production template:

```bash
cp .env.production.example .env
```

### 2. SSL Certificate Setup

Using Let's Encrypt:

```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Generate certificate
sudo certbot certonly --standalone \
  --email admin@yourdomain.com \
  --agree-tos \
  --no-eff-email \
  -d dreamcatcher.yourdomain.com
```

### 3. Docker Deployment

```bash
cd docker
docker compose -f docker-compose.prod.yml up -d
```

### Production HTTPS Enforcement

Production Docker config now enforces HTTPS at multiple layers:

- `docker/nginx-production.conf`
  - Redirects all HTTP (`:80`) traffic to HTTPS (`:443`) with `301`
  - Terminates TLS and forwards `X-Forwarded-Proto` headers
- `docker/docker-compose.prod.yml` backend environment
  - `ENVIRONMENT=production`
  - `FORCE_HTTPS=true`
  - `CORS_ORIGINS=["https://${FULL_DOMAIN}"]`

These settings ensure production requests are served over HTTPS and backend redirects insecure HTTP requests when needed.

### Production Preflight

Validate production configuration before startup:

```bash
./scripts/preflight-production.sh .env
```

Checks include:
- required production mode flags (`ENVIRONMENT=production`, `FORCE_HTTPS=true`)
- strong non-placeholder `SECRET_KEY`
- domain + CORS configuration
- at least one AI key configured
- Docker and Docker Compose availability

### 4. Systemd Service

Create `/etc/systemd/system/dreamcatcher.service`:

```ini
[Unit]
Description=Dreamcatcher AI Idea Factory
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/path/to/dreamcatcher/docker
ExecStart=/usr/bin/docker compose -f docker-compose.prod.yml up -d
ExecStop=/usr/bin/docker compose -f docker-compose.prod.yml down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable dreamcatcher
sudo systemctl start dreamcatcher
```

## Configuration Options

### Voice Processing

- **Whisper Model**: Set `WHISPER_MODEL=base` (or `small`, `medium`, `large`)
- **Offline Voice**: Set `ENABLE_OFFLINE_VOICE=true` for local processing
- **Voice Timeout**: Configure in agent settings

### ComfyUI Integration

1. Install ComfyUI separately
2. Set `COMFY_API_URL` in environment
3. Configure visual generation models
4. Test connection with health check

### Database Options

- **PostgreSQL**: Default, recommended for production
- **Backup**: Automated daily backups to `/opt/dreamcatcher/backups/`
- **Retention**: 30 days by default

## Monitoring

### Health Checks

Check system status:
```bash
curl https://dreamcatcher.yourdomain.com/api/health
```

### Logs

View application logs:
```bash
docker compose -f docker/docker-compose.prod.yml logs -f
```

System logs:
```bash
tail -f /var/log/dreamcatcher/monitor.log
```

### Container Status

```bash
docker ps --filter "name=dreamcatcher"
```

## Troubleshooting

### Common Issues

1. **SSL Certificate Errors**
   - Check domain DNS settings
   - Verify certificate files exist
   - Restart nginx container

2. **API Connection Issues**
   - Verify API keys in `.env`
   - Check internet connectivity
   - Review rate limiting

3. **Voice Capture Not Working**
   - Check microphone permissions
   - Verify Whisper model loading
   - Test audio file upload

4. **Database Connection Errors**
   - Check PostgreSQL container status
   - Verify database credentials
   - Review connection string

### Debug Mode

Enable debug logging:
```bash
echo "DEBUG=true" >> .env
docker compose -f docker/docker-compose.prod.yml restart backend
```

## Maintenance

### Updates

```bash
sudo /path/to/dreamcatcher/scripts/update.sh
```

### Backups

Manual backup:
```bash
sudo /path/to/dreamcatcher/scripts/backup.sh
```

### SSL Renewal

Automatic renewal is configured, but manual renewal:
```bash
sudo certbot renew
```

## Security

### Firewall

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

### API Rate Limiting

Nginx configuration includes rate limiting:
- API: 10 requests/second
- Uploads: 2 requests/second

### Data Protection

- All data stored locally
- Encrypted database connections
- API keys stored securely
- Regular security updates

## Scaling

### Multiple Instances

Deploy multiple agent containers:
```bash
docker compose -f docker-compose.prod.yml up -d --scale backend=3
```

### Load Balancing

Add load balancer to nginx configuration for high availability.

### Performance Monitoring

Enable metrics collection:
```bash
echo "ENABLE_METRICS=true" >> .env
```

## Support

- Check logs first: `/var/log/dreamcatcher/`
- Review health endpoints: `/api/health`
- Monitor resource usage: `docker stats`
- Test individual components

Your personal AI idea factory is now operational! 🚀

*Remember: This system runs in your basement, thinks about your ideas 24/7, and never forgets a spark of genius.*
