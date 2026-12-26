import base from './playwright.config';
export default {...base,testMatch:'robby-balance.spec.ts',use:{...base.use,baseURL:'http://127.0.0.1:4473'},webServer:{command:'python3 -m http.server 4473 --bind 127.0.0.1 --directory /tmp/jt-robby44-site-i48omnxg',url:'http://127.0.0.1:4473',reuseExistingServer:false}};
