export default defineNuxtConfig({
 compatibilityDate:'2025-07-15', devtools:{enabled:false}, ssr:false,
 extends:['@nuxt-layers/theme-manager','@nuxt-layers/ui','@nuxt-layers/audit/nuxt'],
 css:['~/assets/css/acceptance.css'], app:{head:{htmlAttrs:{lang:'en-GB',dir:'ltr'}}},
 runtimeConfig:{themeManager:{mode:'test'}},
 routeRules:{'/**':{headers:{'Cache-Control':'private, no-store','Content-Security-Policy':"frame-ancestors 'none'",'X-Frame-Options':'DENY'}}},
})
