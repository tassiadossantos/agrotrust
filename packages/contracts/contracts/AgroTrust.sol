// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts-upgradeable/access/AccessControlUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/security/PausableUpgradeable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

/**
 * @title AgroTrust
 * @notice Contrato de rastreabilidade de grãos na cadeia de valor
 * @dev Armazena APENAS hashes. Dados completos ficam off-chain.
 */
contract AgroTrust is AccessControlUpgradeable, PausableUpgradeable, UUPSUpgradeable {
    
    // ═══════════════════════════════════════════════════════════
    // ROLES
    // ═══════════════════════════════════════════════════════════
    bytes32 public constant PRODUTOR_ROLE = keccak256("PRODUTOR_ROLE");
    bytes32 public constant COOPERATIVA_ROLE = keccak256("COOPERATIVA_ROLE");
    bytes32 public constant TRADER_ROLE = keccak256("TRADER_ROLE");
    bytes32 public constant EXPORTADOR_ROLE = keccak256("EXPORTADOR_ROLE");
    bytes32 public constant LABORATORIO_ROLE = keccak256("LABORATORIO_ROLE");
    bytes32 public constant AUDITOR_ROLE = keccak256("AUDITOR_ROLE");
    
    // ═══════════════════════════════════════════════════════════
    // STRUCTS
    // ═══════════════════════════════════════════════════════════
    
    enum StatusLote {
        NAO_REGISTRADO,
        PLANTADO,
        INSUMO_REGISTRADO,
        COLHIDO,
        ARMAZENADO,
        VENDIDO,
        EMBARCADO,
        ENTREGUE,
        REJEITADO
    }
    
    enum TipoEvento {
        PLANTIO,
        APLICACAO_INSUMO,
        COLHEITA,
        RECEBIMENTO,
        TRANSFERENCIA,
        EMBARQUE,
        ENTREGA,
        AUDITORIA
    }
    
    struct Lote {
        bytes32 id;
        address produtor;
        StatusLote status;
        bytes32 hashDadosIniciais;
        uint256 timestampCriacao;
        uint256 timestampUltimaAtualizacao;
        bool ativo;
    }
    
    struct EventoLote {
        bytes32 hashDados;
        bytes32 hashDocumento;
        address operador;
        TipoEvento tipo;
        uint256 timestamp;
        StatusLote statusNovo;
        string ipfsCID;
    }
    
    struct Transferencia {
        address de;
        address para;
        bytes32 hashContrato;
        bytes32 hashPreco;
        uint256 timestamp;
    }
    
    // ═══════════════════════════════════════════════════════════
    // STATE
    // ═══════════════════════════════════════════════════════════
    
    mapping(bytes32 => Lote) private _lotes;
    mapping(bytes32 => EventoLote[]) private _eventos;
    mapping(bytes32 => Transferencia[]) private _transferencias;
    mapping(address => bytes32[]) private _lotesDoProdutor;
    mapping(address => bytes32[]) private _lotesDaCooperativa;
    
    uint256 public totalLotes;
    uint256 public totalEventos;
    
    // ═══════════════════════════════════════════════════════════
    // EVENTS
    // ═══════════════════════════════════════════════════════════
    
    event LoteCriado(
        bytes32 indexed idLote,
        address indexed produtor,
        bytes32 hashDadosIniciais,
        uint256 timestamp
    );
    
    event EventoRegistrado(
        bytes32 indexed idLote,
        TipoEvento indexed tipo,
        bytes32 hashDados,
        address indexed operador,
        uint256 timestamp
    );
    
    event TransferenciaRegistrada(
        bytes32 indexed idLote,
        address indexed de,
        address indexed para,
        uint256 timestamp
    );
    
    // ═══════════════════════════════════════════════════════════
    // INITIALIZER
    // ═══════════════════════════════════════════════════════════
    
    function initialize(address admin) public initializer {
        __AccessControl_init();
        __Pausable_init();
        __UUPSUpgradeable_init();
        
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(AUDITOR_ROLE, admin);
    }
    
    function _authorizeUpgrade(address) internal override onlyRole(DEFAULT_ADMIN_ROLE) {}
    
    // ═══════════════════════════════════════════════════════════
    // FUNCOES PRINCIPAIS
    // ═══════════════════════════════════════════════════════════
    
    function registrarLote(
        bytes32 _idLote,
        bytes32 _hashDadosIniciais,
        string calldata _ipfsCID
    ) external whenNotPaused onlyRole(PRODUTOR_ROLE) {
        require(_lotes[_idLote].timestampCriacao == 0, "Lote ja existe");
        require(_hashDadosIniciais != bytes32(0), "Hash invalido");
        require(bytes(_ipfsCID).length > 0, "IPFS CID vazio");
        
        _lotes[_idLote] = Lote({
            id: _idLote,
            produtor: msg.sender,
            status: StatusLote.PLANTADO,
            hashDadosIniciais: _hashDadosIniciais,
            timestampCriacao: block.timestamp,
            timestampUltimaAtualizacao: block.timestamp,
            ativo: true
        });
        
        _eventos[_idLote].push(EventoLote({
            hashDados: _hashDadosIniciais,
            hashDocumento: bytes32(0),
            operador: msg.sender,
            tipo: TipoEvento.PLANTIO,
            timestamp: block.timestamp,
            statusNovo: StatusLote.PLANTADO,
            ipfsCID: _ipfsCID
        }));
        
        _lotesDoProdutor[msg.sender].push(_idLote);
        
        totalLotes++;
        totalEventos++;
        
        emit LoteCriado(_idLote, msg.sender, _hashDadosIniciais, block.timestamp);
    }
    
    function registrarAplicacaoInsumo(
        bytes32 _idLote,
        bytes32 _hashAplicacao,
        bytes32 _hashDocumentoFiscal,
        string calldata _ipfsCID
    ) external whenNotPaused onlyRole(PRODUTOR_ROLE) {
        Lote storage lote = _lotes[_idLote];
        require(lote.timestampCriacao != 0, "Lote nao existe");
        require(lote.ativo, "Lote inativo");
        require(lote.produtor == msg.sender, "Apenas produtor pode registrar");
        require(
            lote.status == StatusLote.PLANTADO || 
            lote.status == StatusLote.INSUMO_REGISTRADO,
            "Status invalido para aplicacao"
        );
        require(_hashAplicacao != bytes32(0), "Hash invalido");
        
        lote.status = StatusLote.INSUMO_REGISTRADO;
        lote.timestampUltimaAtualizacao = block.timestamp;
        
        _eventos[_idLote].push(EventoLote({
            hashDados: _hashAplicacao,
            hashDocumento: _hashDocumentoFiscal,
            operador: msg.sender,
            tipo: TipoEvento.APLICACAO_INSUMO,
            timestamp: block.timestamp,
            statusNovo: StatusLote.INSUMO_REGISTRADO,
            ipfsCID: _ipfsCID
        }));
        
        totalEventos++;
        
        emit EventoRegistrado(_idLote, TipoEvento.APLICACAO_INSUMO, _hashAplicacao, msg.sender, block.timestamp);
    }
    
    function registrarColheita(
        bytes32 _idLote,
        bytes32 _hashColheita,
        bytes32 _hashDocumentoColheita,
        string calldata _ipfsCID
    ) external whenNotPaused onlyRole(PRODUTOR_ROLE) {
        Lote storage lote = _lotes[_idLote];
        require(lote.timestampCriacao != 0, "Lote nao existe");
        require(lote.ativo, "Lote inativo");
        require(lote.produtor == msg.sender, "Apenas produtor pode registrar");
        require(lote.status == StatusLote.INSUMO_REGISTRADO, "Status invalido para colheita");
        
        lote.status = StatusLote.COLHIDO;
        lote.timestampUltimaAtualizacao = block.timestamp;
        
        _eventos[_idLote].push(EventoLote({
            hashDados: _hashColheita,
            hashDocumento: _hashDocumentoColheita,
            operador: msg.sender,
            tipo: TipoEvento.COLHEITA,
            timestamp: block.timestamp,
            statusNovo: StatusLote.COLHIDO,
            ipfsCID: _ipfsCID
        }));
        
        totalEventos++;
        
        emit EventoRegistrado(_idLote, TipoEvento.COLHEITA, _hashColheita, msg.sender, block.timestamp);
    }
    
    function registrarRecebimento(
        bytes32 _idLote,
        bytes32 _hashRecebimento,
        bytes32 _hashLaudo,
        string calldata _ipfsCID
    ) external whenNotPaused onlyRole(COOPERATIVA_ROLE) {
        Lote storage lote = _lotes[_idLote];
        require(lote.timestampCriacao != 0, "Lote nao existe");
        require(lote.ativo, "Lote inativo");
        require(lote.status == StatusLote.COLHIDO, "Status invalido para recebimento");
        require(_hashRecebimento != bytes32(0), "Hash invalido");
        
        lote.status = StatusLote.ARMAZENADO;
        lote.timestampUltimaAtualizacao = block.timestamp;
        
        _eventos[_idLote].push(EventoLote({
            hashDados: _hashRecebimento,
            hashDocumento: _hashLaudo,
            operador: msg.sender,
            tipo: TipoEvento.RECEBIMENTO,
            timestamp: block.timestamp,
            statusNovo: StatusLote.ARMAZENADO,
            ipfsCID: _ipfsCID
        }));
        
        _lotesDaCooperativa[msg.sender].push(_idLote);
        
        totalEventos++;
        
        emit EventoRegistrado(_idLote, TipoEvento.RECEBIMENTO, _hashRecebimento, msg.sender, block.timestamp);
    }
    
    function registrarTransferencia(
        bytes32 _idLote,
        address _para,
        bytes32 _hashContrato,
        bytes32 _hashPreco,
        string calldata _ipfsCID
    ) external whenNotPaused {
        Lote storage lote = _lotes[_idLote];
        require(lote.timestampCriacao != 0, "Lote nao existe");
        require(lote.ativo, "Lote inativo");
        require(
            lote.status == StatusLote.ARMAZENADO || 
            lote.status == StatusLote.VENDIDO,
            "Status invalido para transferencia"
        );
        
        require(
            hasRole(COOPERATIVA_ROLE, msg.sender) || 
            hasRole(TRADER_ROLE, msg.sender),
            "Sem permissao para transferir"
        );
        
        require(
            hasRole(TRADER_ROLE, _para) || 
            hasRole(EXPORTADOR_ROLE, _para),
            "Destinatario invalido"
        );
        
        require(msg.sender != _para, "Auto-transferencia invalida");
        
        lote.status = StatusLote.VENDIDO;
        lote.timestampUltimaAtualizacao = block.timestamp;
        
        _transferencias[_idLote].push(Transferencia({
            de: msg.sender,
            para: _para,
            hashContrato: _hashContrato,
            hashPreco: _hashPreco,
            timestamp: block.timestamp
        }));
        
        _eventos[_idLote].push(EventoLote({
            hashDados: _hashContrato,
            hashDocumento: _hashPreco,
            operador: msg.sender,
            tipo: TipoEvento.TRANSFERENCIA,
            timestamp: block.timestamp,
            statusNovo: StatusLote.VENDIDO,
            ipfsCID: _ipfsCID
        }));
        
        totalEventos++;
        
        emit TransferenciaRegistrada(_idLote, msg.sender, _para, block.timestamp);
    }
    
    function registrarEmbarque(
        bytes32 _idLote,
        bytes32 _hashEmbarque,
        bytes32 _hashBL,
        bytes32 _hashCertificado,
        string calldata _ipfsCID
    ) external whenNotPaused onlyRole(EXPORTADOR_ROLE) {
        Lote storage lote = _lotes[_idLote];
        require(lote.timestampCriacao != 0, "Lote nao existe");
        require(lote.ativo, "Lote inativo");
        require(lote.status == StatusLote.VENDIDO, "Status invalido para embarque");
        
        lote.status = StatusLote.EMBARCADO;
        lote.timestampUltimaAtualizacao = block.timestamp;
        
        _eventos[_idLote].push(EventoLote({
            hashDados: _hashEmbarque,
            hashDocumento: _hashBL,
            operador: msg.sender,
            tipo: TipoEvento.EMBARQUE,
            timestamp: block.timestamp,
            statusNovo: StatusLote.EMBARCADO,
            ipfsCID: _ipfsCID
        }));
        
        totalEventos++;
        
        emit EventoRegistrado(_idLote, TipoEvento.EMBARQUE, _hashEmbarque, msg.sender, block.timestamp);
    }
    
    function registrarEntrega(
        bytes32 _idLote,
        bytes32 _hashDestino,
        string calldata _ipfsCID
    ) external whenNotPaused onlyRole(EXPORTADOR_ROLE) {
        Lote storage lote = _lotes[_idLote];
        require(lote.timestampCriacao != 0, "Lote nao existe");
        require(lote.ativo, "Lote inativo");
        require(lote.status == StatusLote.EMBARCADO, "Status invalido para entrega");
        
        lote.status = StatusLote.ENTREGUE;
        lote.timestampUltimaAtualizacao = block.timestamp;
        
        _eventos[_idLote].push(EventoLote({
            hashDados: _hashDestino,
            hashDocumento: bytes32(0),
            operador: msg.sender,
            tipo: TipoEvento.ENTREGA,
            timestamp: block.timestamp,
            statusNovo: StatusLote.ENTREGUE,
            ipfsCID: _ipfsCID
        }));
        
        totalEventos++;
        
        emit EventoRegistrado(_idLote, TipoEvento.ENTREGA, _hashDestino, msg.sender, block.timestamp);
    }
    
    // ═══════════════════════════════════════════════════════════
    // VERIFICACAO
    // ═══════════════════════════════════════════════════════════
    
    function verificarIntegridade(
        bytes32 _idLote,
        uint256 _indiceEvento,
        bytes32 _hashFornecido
    ) external view returns (bool) {
        require(_lotes[_idLote].timestampCriacao != 0, "Lote nao existe");
        require(_indiceEvento < _eventos[_idLote].length, "Indice invalido");
        
        EventoLote memory evento = _eventos[_idLote][_indiceEvento];
        return evento.hashDados == _hashFornecido;
    }
    
    // ═══════════════════════════════════════════════════════════
    // CONSULTAS
    // ═══════════════════════════════════════════════════════════
    
    function obterLote(bytes32 _idLote) external view returns (Lote memory) {
        require(_lotes[_idLote].timestampCriacao != 0, "Lote nao existe");
        return _lotes[_idLote];
    }
    
    function obterEventos(bytes32 _idLote) external view returns (EventoLote[] memory) {
        require(_lotes[_idLote].timestampCriacao != 0, "Lote nao existe");
        return _eventos[_idLote];
    }
    
    function obterTransferencias(bytes32 _idLote) external view returns (Transferencia[] memory) {
        require(_lotes[_idLote].timestampCriacao != 0, "Lote nao existe");
        return _transferencias[_idLote];
    }
    
    function obterLotesDoProdutor(address _produtor) external view returns (bytes32[] memory) {
        return _lotesDoProdutor[_produtor];
    }
    
    function obterLotesDaCooperativa(address _cooperativa) external view returns (bytes32[] memory) {
        return _lotesDaCooperativa[_cooperativa];
    }
    
    function contarEventos(bytes32 _idLote) external view returns (uint256) {
        return _eventos[_idLote].length;
    }
}
