#!/bin/bash

###############################################################################
# QWK Rewards - Production Deployment Script
###############################################################################
# This script deploys the QWK Rewards application to production
# Usage: ./deploy.sh [backend|frontend|all]
###############################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
APP_DIR="/var/www/qwkrewards"
BACKEND_DIR="$APP_DIR/qwkrewards-backend"
FRONTEND_DIR="$APP_DIR/qwkrewards-admin-dashboard"

# Functions
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}➜ $1${NC}"
}

# Check if running as root
check_root() {
    if [ "$EUID" -eq 0 ]; then
        print_error "Please do not run this script as root"
        exit 1
    fi
}

# Deploy Backend
deploy_backend() {
    print_info "Deploying Backend..."

    cd "$BACKEND_DIR"

    # Install dependencies
    print_info "Installing dependencies..."
    npm ci --only=production

    # Run migrations
    print_info "Running database migrations..."
    npx prisma migrate deploy

    # Generate Prisma client
    print_info "Generating Prisma client..."
    npx prisma generate

    # Restart PM2 process
    print_info "Restarting backend service..."
    pm2 restart qwkrewards-backend || pm2 start ecosystem.config.js

    print_success "Backend deployed successfully!"
}

# Deploy Frontend
deploy_frontend() {
    print_info "Deploying Frontend..."

    cd "$FRONTEND_DIR"

    # Install dependencies
    print_info "Installing dependencies..."
    npm ci

    # Build frontend
    print_info "Building frontend..."
    npm run build

    # No need to restart Caddy - it serves static files
    print_success "Frontend deployed successfully!"
    print_info "Caddy will automatically serve the new files"
}

# Main deployment logic
main() {
    check_root

    DEPLOY_TARGET="${1:-all}"

    echo ""
    print_info "Starting QWK Rewards Deployment"
    print_info "Target: $DEPLOY_TARGET"
    echo ""

    case $DEPLOY_TARGET in
        backend)
            deploy_backend
            ;;
        frontend)
            deploy_frontend
            ;;
        all)
            deploy_backend
            echo ""
            deploy_frontend
            ;;
        *)
            print_error "Invalid target: $DEPLOY_TARGET"
            echo "Usage: $0 [backend|frontend|all]"
            exit 1
            ;;
    esac

    echo ""
    print_success "Deployment completed!"
    echo ""

    # Show PM2 status
    if [ "$DEPLOY_TARGET" = "backend" ] || [ "$DEPLOY_TARGET" = "all" ]; then
        print_info "PM2 Status:"
        pm2 status
    fi
}

# Run main function
main "$@"
