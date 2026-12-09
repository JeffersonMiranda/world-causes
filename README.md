# World Causes *(Work in Progress)*

An interactive, bilingual (EN/PT) global data visualization platform built to make fundamental information about the world accessible to everyone—helping people understand global challenges impartially through reliable, verified data sources.

**[Live Preview ↗](https://main.d2kshd6k543hal.amplifyapp.com/)**

## Preview

<!-- Drag and drop your demo .mp4 video here in GitHub's web editor -->

## About the Project

This project is actively evolving with a strong focus on **product direction, information clarity, and UI/UX design**. It was built using **AI-assisted development workflows** to accelerate engineering execution while maintaining clean architecture, responsive interactions, and accessible data exploration.

## Tech Stack

- **Core:** Vue 3, TypeScript, Vite
- **Data Visualization & Maps:** D3 (`d3-geo`, `d3-zoom`, `d3-transition`, `d3-selection`, `d3-ease`), TopoJSON (`topojson-client`, `world-atlas`)
- **Internationalization:** Vue I18n
- **Data Pipelines:** TypeScript scripts (`tsx`) fetching and normalizing global indicators
- **Code Quality & Tooling:** ESLint, Prettier, pnpm

## Running Locally

```bash
# Install dependencies
pnpm install

# Start local development server
pnpm dev

# Build for production
pnpm build