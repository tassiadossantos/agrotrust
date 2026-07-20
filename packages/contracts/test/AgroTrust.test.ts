import { expect } from "chai";
import { ethers, upgrades } from "hardhat";
import { AgroTrust } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("AgroTrust", function () {
  let agrotrust: AgroTrust;
  let admin: SignerWithAddress;
  let produtor1: SignerWithAddress;
  let produtor2: SignerWithAddress;
  let cooperativa1: SignerWithAddress;
  let trader1: SignerWithAddress;
  let exportador1: SignerWithAddress;

  const PRODUTOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("PRODUTOR_ROLE"));
  const COOPERATIVA_ROLE = ethers.keccak256(ethers.toUtf8Bytes("COOPERATIVA_ROLE"));
  const TRADER_ROLE = ethers.keccak256(ethers.toUtf8Bytes("TRADER_ROLE"));
  const EXPORTADOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("EXPORTADOR_ROLE"));

  beforeEach(async function () {
    [admin, produtor1, produtor2, cooperativa1, trader1, exportador1] = await ethers.getSigners();

    const AgroTrust = await ethers.getContractFactory("AgroTrust");
    agrotrust = (await upgrades.deployProxy(AgroTrust, [admin.address], {
      initializer: "initialize",
      kind: "uups",
    })) as unknown as AgroTrust;
    await agrotrust.waitForDeployment();

    // Grant roles
    await agrotrust.grantRole(PRODUTOR_ROLE, produtor1.address);
    await agrotrust.grantRole(PRODUTOR_ROLE, produtor2.address);
    await agrotrust.grantRole(COOPERATIVA_ROLE, cooperativa1.address);
    await agrotrust.grantRole(TRADER_ROLE, trader1.address);
    await agrotrust.grantRole(EXPORTADOR_ROLE, exportador1.address);
  });

  describe("Initialization", function () {
    it("should set admin correctly", async function () {
      const DEFAULT_ADMIN_ROLE = await agrotrust.DEFAULT_ADMIN_ROLE();
      expect(await agrotrust.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.be.true;
    });

    it("should set auditor role for admin", async function () {
      const AUDITOR_ROLE = await agrotrust.AUDITOR_ROLE();
      expect(await agrotrust.hasRole(AUDITOR_ROLE, admin.address)).to.be.true;
    });

    it("should start with zero lotes", async function () {
      expect(await agrotrust.totalLotes()).to.equal(0);
    });
  });

  describe("RegistrarLote", function () {
    const idLote = ethers.keccak256(ethers.toUtf8Bytes("LOTE-001"));
    const hashDados = ethers.keccak256(ethers.toUtf8Bytes("dados-plantio-001"));
    const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

    it("should register a new lote", async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);

      const lote = await agrotrust.obterLote(idLote);
      expect(lote.produtor).to.equal(produtor1.address);
      expect(lote.status).to.equal(1); // PLANTADO
      expect(lote.hashDadosIniciais).to.equal(hashDados);
      expect(lote.ativo).to.be.true;
    });

    it("should emit LoteCriado event", async function () {
      await expect(agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID))
        .to.emit(agrotrust, "LoteCriado")
        .withArgs(idLote, produtor1.address, hashDados, await getBlockTimestamp());
    });

    it("should increment totalLotes", async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
      expect(await agrotrust.totalLotes()).to.equal(1);
    });

    it("should fail if lote already exists", async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
      await expect(
        agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID)
      ).to.be.revertedWith("Lote ja existe");
    });

    it("should fail if not PRODUTOR_ROLE", async function () {
      await expect(
        agrotrust.connect(cooperativa1).registrarLote(idLote, hashDados, ipfsCID)
      ).to.be.reverted;
    });

    it("should fail if hash is zero", async function () {
      await expect(
        agrotrust.connect(produtor1).registrarLote(idLote, ethers.ZeroHash, ipfsCID)
      ).to.be.revertedWith("Hash invalido");
    });

    it("should fail if IPFS CID is empty", async function () {
      await expect(
        agrotrust.connect(produtor1).registrarLote(idLote, hashDados, "")
      ).to.be.revertedWith("IPFS CID vazio");
    });

    it("should track lotes per producer", async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
      const lotes = await agrotrust.obterLotesDoProdutor(produtor1.address);
      expect(lotes.length).to.equal(1);
      expect(lotes[0]).to.equal(idLote);
    });
  });

  describe("RegistrarAplicacaoInsumo", function () {
    const idLote = ethers.keccak256(ethers.toUtf8Bytes("LOTE-001"));
    const hashDados = ethers.keccak256(ethers.toUtf8Bytes("dados-plantio-001"));
    const hashAplicacao = ethers.keccak256(ethers.toUtf8Bytes("dados-aplicacao-001"));
    const hashNF = ethers.keccak256(ethers.toUtf8Bytes("nf-001"));
    const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

    beforeEach(async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
    });

    it("should register application", async function () {
      await agrotrust.connect(produtor1).registrarAplicacaoInsumo(idLote, hashAplicacao, hashNF, ipfsCID);

      const lote = await agrotrust.obterLote(idLote);
      expect(lote.status).to.equal(2); // INSUMO_REGISTRADO
    });

    it("should fail if status is COLHIDO", async function () {
      // Register colheita first
      const hashColheita = ethers.keccak256(ethers.toUtf8Bytes("dados-colheita"));
      await agrotrust.connect(produtor1).registrarColheita(idLote, hashColheita, hashNF, ipfsCID);

      await expect(
        agrotrust.connect(produtor1).registrarAplicacaoInsumo(idLote, hashAplicacao, hashNF, ipfsCID)
      ).to.be.revertedWith("Status invalido para aplicacao");
    });
  });

  describe("RegistrarColheita", function () {
    const idLote = ethers.keccak256(ethers.toUtf8Bytes("LOTE-001"));
    const hashDados = ethers.keccak256(ethers.toUtf8Bytes("dados-plantio-001"));
    const hashAplicacao = ethers.keccak256(ethers.toUtf8Bytes("dados-aplicacao-001"));
    const hashColheita = ethers.keccak256(ethers.toUtf8Bytes("dados-colheita-001"));
    const hashNF = ethers.keccak256(ethers.toUtf8Bytes("nf-001"));
    const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

    beforeEach(async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
      await agrotrust.connect(produtor1).registrarAplicacaoInsumo(idLote, hashAplicacao, hashNF, ipfsCID);
    });

    it("should register colheita", async function () {
      await agrotrust.connect(produtor1).registrarColheita(idLote, hashColheita, hashNF, ipfsCID);

      const lote = await agrotrust.obterLote(idLote);
      expect(lote.status).to.equal(3); // COLHIDO
    });

    it("should fail if status is PLANTADO", async function () {
      const idLote2 = ethers.keccak256(ethers.toUtf8Bytes("LOTE-002"));
      await agrotrust.connect(produtor1).registrarLote(idLote2, hashDados, ipfsCID);

      await expect(
        agrotrust.connect(produtor1).registrarColheita(idLote2, hashColheita, hashNF, ipfsCID)
      ).to.be.revertedWith("Status invalido para colheita");
    });
  });

  describe("RegistrarRecebimento", function () {
    const idLote = ethers.keccak256(ethers.toUtf8Bytes("LOTE-001"));
    const hashDados = ethers.keccak256(ethers.toUtf8Bytes("dados-plantio-001"));
    const hashAplicacao = ethers.keccak256(ethers.toUtf8Bytes("dados-aplicacao-001"));
    const hashColheita = ethers.keccak256(ethers.toUtf8Bytes("dados-colheita-001"));
    const hashRecebimento = ethers.keccak256(ethers.toUtf8Bytes("dados-recebimento-001"));
    const hashLaudo = ethers.keccak256(ethers.toUtf8Bytes("laudo-001"));
    const hashNF = ethers.keccak256(ethers.toUtf8Bytes("nf-001"));
    const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

    beforeEach(async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
      await agrotrust.connect(produtor1).registrarAplicacaoInsumo(idLote, hashAplicacao, hashNF, ipfsCID);
      await agrotrust.connect(produtor1).registrarColheita(idLote, hashColheita, hashNF, ipfsCID);
    });

    it("should register recebimento", async function () {
      await agrotrust.connect(cooperativa1).registrarRecebimento(idLote, hashRecebimento, hashLaudo, ipfsCID);

      const lote = await agrotrust.obterLote(idLote);
      expect(lote.status).to.equal(4); // ARMAZENADO
    });

    it("should track lotes per cooperative", async function () {
      await agrotrust.connect(cooperativa1).registrarRecebimento(idLote, hashRecebimento, hashLaudo, ipfsCID);

      const lotes = await agrotrust.obterLotesDaCooperativa(cooperativa1.address);
      expect(lotes.length).to.equal(1);
      expect(lotes[0]).to.equal(idLote);
    });

    it("should fail if not COOPERATIVA_ROLE", async function () {
      await expect(
        agrotrust.connect(produtor1).registrarRecebimento(idLote, hashRecebimento, hashLaudo, ipfsCID)
      ).to.be.reverted;
    });
  });

  describe("RegistrarTransferencia", function () {
    const idLote = ethers.keccak256(ethers.toUtf8Bytes("LOTE-001"));
    const hashDados = ethers.keccak256(ethers.toUtf8Bytes("dados-plantio-001"));
    const hashAplicacao = ethers.keccak256(ethers.toUtf8Bytes("dados-aplicacao-001"));
    const hashColheita = ethers.keccak256(ethers.toUtf8Bytes("dados-colheita-001"));
    const hashRecebimento = ethers.keccak256(ethers.toUtf8Bytes("dados-recebimento-001"));
    const hashLaudo = ethers.keccak256(ethers.toUtf8Bytes("laudo-001"));
    const hashContrato = ethers.keccak256(ethers.toUtf8Bytes("contrato-001"));
    const hashPreco = ethers.keccak256(ethers.toUtf8Bytes("preco-001"));
    const hashNF = ethers.keccak256(ethers.toUtf8Bytes("nf-001"));
    const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

    beforeEach(async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
      await agrotrust.connect(produtor1).registrarAplicacaoInsumo(idLote, hashAplicacao, hashNF, ipfsCID);
      await agrotrust.connect(produtor1).registrarColheita(idLote, hashColheita, hashNF, ipfsCID);
      await agrotrust.connect(cooperativa1).registrarRecebimento(idLote, hashRecebimento, hashLaudo, ipfsCID);
    });

    it("should register transferencia", async function () {
      await agrotrust.connect(cooperativa1).registrarTransferencia(
        idLote,
        trader1.address,
        hashContrato,
        hashPreco,
        ipfsCID
      );

      const lote = await agrotrust.obterLote(idLote);
      expect(lote.status).to.equal(5); // VENDIDO

      const transferencias = await agrotrust.obterTransferencias(idLote);
      expect(transferencias.length).to.equal(1);
      expect(transferencias[0].de).to.equal(cooperativa1.address);
      expect(transferencias[0].para).to.equal(trader1.address);
    });

    it("should emit TransferenciaRegistrada event", async function () {
      await expect(
        agrotrust.connect(cooperativa1).registrarTransferencia(
          idLote,
          trader1.address,
          hashContrato,
          hashPreco,
          ipfsCID
        )
      ).to.emit(agrotrust, "TransferenciaRegistrada");
    });

    it("should fail if self-transfer", async function () {
      await expect(
        agrotrust.connect(cooperativa1).registrarTransferencia(
          idLote,
          cooperativa1.address,
          hashContrato,
          hashPreco,
          ipfsCID
        )
      ).to.be.revertedWith("Auto-transferencia invalida");
    });

    it("should fail if invalid recipient", async function () {
      await expect(
        agrotrust.connect(cooperativa1).registrarTransferencia(
          idLote,
          produtor2.address,
          hashContrato,
          hashPreco,
          ipfsCID
        )
      ).to.be.revertedWith("Destinatario invalido");
    });
  });

  describe("VerificarIntegridade", function () {
    const idLote = ethers.keccak256(ethers.toUtf8Bytes("LOTE-001"));
    const hashDados = ethers.keccak256(ethers.toUtf8Bytes("dados-plantio-001"));
    const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

    beforeEach(async function () {
      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
    });

    it("should verify integrity with correct hash", async function () {
      const result = await agrotrust.verificarIntegridade(idLote, 0, hashDados);
      expect(result).to.be.true;
    });

    it("should fail integrity with wrong hash", async function () {
      const wrongHash = ethers.keccak256(ethers.toUtf8Bytes("wrong-hash"));
      const result = await agrotrust.verificarIntegridade(idLote, 0, wrongHash);
      expect(result).to.be.false;
    });

    it("should revert for invalid index", async function () {
      await expect(
        agrotrust.verificarIntegridade(idLote, 5, hashDados)
      ).to.be.revertedWith("Indice invalido");
    });
  });

  describe("Pausable", function () {
    it("should pause and unpause", async function () {
      await agrotrust.connect(admin).pause();
      
      const idLote = ethers.keccak256(ethers.toUtf8Bytes("LOTE-001"));
      const hashDados = ethers.keccak256(ethers.toUtf8Bytes("dados-plantio-001"));
      const ipfsCID = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";

      await expect(
        agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID)
      ).to.be.revertedWith("Pausable: paused");

      await agrotrust.connect(admin).unpause();

      await agrotrust.connect(produtor1).registrarLote(idLote, hashDados, ipfsCID);
      const lote = await agrotrust.obterLote(idLote);
      expect(lote.status).to.equal(1); // PLANTADO
    });
  });

  async function getBlockTimestamp(): Promise<bigint> {
    const block = await ethers.provider.getBlock("latest");
    return block!.timestamp;
  }
});
