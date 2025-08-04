const PolicyStorage = artifacts.require("PolicyStorage");

module.exports = function(deployer) {
  deployer.deploy(PolicyStorage);
};