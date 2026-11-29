import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',testMatch:'*.spec.ts',fullyParallel:false,workers:1,timeout:60000,expect:{timeout:15000},
 use:{baseURL:'http://127.0.0.1:4438',headless:true,launchOptions:{args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}},
 webServer:{command:'npm run dev -- --port 4438 --ignore-lock',url:'http://127.0.0.1:4438',reuseExistingServer:!process.env.CI},
 projects:[{name:'desktop',use:{viewport:{width:1440,height:1000}}},{name:'mobile',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}}],
});
