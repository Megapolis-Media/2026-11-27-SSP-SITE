import path from 'node:path';
const nextConfig={output:'export',trailingSlash:true,webpack(config,{isServer,webpack}){if(!isServer)config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^node:(fs|https)$/,path.resolve('app/control/browser-platform.mjs')));return config}};
export default nextConfig;
