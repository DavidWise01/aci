// CONTROL: the v0.1 parser pretending to be v0.2. The corpus must catch it.
const {parse}=require("../../tools/haci.js");module.exports={parse:t=>({version:"0.2",...parse(t)})};
