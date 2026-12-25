#!/usr/bin/env bash
set -eu
npm ci
exec npm run dev
