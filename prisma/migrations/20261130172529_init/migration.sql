-- CreateTable
CREATE TABLE "unidade_lotacao" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sigla" TEXT NOT NULL,
    "nome_orgao" TEXT NOT NULL,
    "limite_teletrab_pct" REAL NOT NULL DEFAULT 20.0,
    "atualizado_em" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "servidor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "senha_hash" TEXT NOT NULL,
    "cpf" TEXT,
    "matricula" TEXT,
    "nome_completo" TEXT NOT NULL,
    "cargo_funcao" TEXT NOT NULL DEFAULT 'Analista de Sistemas',
    "perfil_rbac" TEXT NOT NULL DEFAULT 'SERVIDOR',
    "em_teletrabalho" BOOLEAN NOT NULL DEFAULT true,
    "unidade_id" TEXT,
    "chefia_imediata_id" TEXT,
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" DATETIME NOT NULL,
    CONSTRAINT "servidor_unidade_id_fkey" FOREIGN KEY ("unidade_id") REFERENCES "unidade_lotacao" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "servidor_chefia_imediata_id_fkey" FOREIGN KEY ("chefia_imediata_id") REFERENCES "servidor" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "password_reset_token" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "servidor_id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expira_em" DATETIME NOT NULL,
    "usado" BOOLEAN NOT NULL DEFAULT false,
    "usado_em" DATETIME,
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "password_reset_token_servidor_id_fkey" FOREIGN KEY ("servidor_id") REFERENCES "servidor" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "parametro_complexidade" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "faixa_nome" TEXT NOT NULL,
    "criterio_parametro" TEXT NOT NULL,
    "horas_min" INTEGER NOT NULL,
    "horas_max" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "plano_trabalho" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "servidor_id" TEXT NOT NULL,
    "chefia_id" TEXT NOT NULL,
    "plano_origem_clone_id" TEXT,
    "ano_competencia" INTEGER NOT NULL,
    "mes_competencia" INTEGER NOT NULL,
    "versao" INTEGER NOT NULL DEFAULT 1,
    "modalidade" TEXT NOT NULL,
    "horas_presenciais" REAL NOT NULL DEFAULT 0,
    "horas_teletrabalho" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RASCUNHO',
    "aceite_servidor_em" DATETIME,
    "aceite_chefia_em" DATETIME,
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" DATETIME NOT NULL,
    CONSTRAINT "plano_trabalho_servidor_id_fkey" FOREIGN KEY ("servidor_id") REFERENCES "servidor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "plano_trabalho_chefia_id_fkey" FOREIGN KEY ("chefia_id") REFERENCES "servidor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "plano_trabalho_plano_origem_clone_id_fkey" FOREIGN KEY ("plano_origem_clone_id") REFERENCES "plano_trabalho" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "meta_atividade" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plano_id" TEXT NOT NULL,
    "parametro_complexidade_id" TEXT NOT NULL,
    "titulo_meta" TEXT NOT NULL,
    "descricao_entrega" TEXT NOT NULL,
    "horas_estimadas" REAL NOT NULL,
    "data_prazo" DATETIME NOT NULL,
    "status_execucao" TEXT NOT NULL DEFAULT 'A_FAZER',
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" DATETIME NOT NULL,
    CONSTRAINT "meta_atividade_plano_id_fkey" FOREIGN KEY ("plano_id") REFERENCES "plano_trabalho" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "meta_atividade_parametro_complexidade_id_fkey" FOREIGN KEY ("parametro_complexidade_id") REFERENCES "parametro_complexidade" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "evidencia_entrega" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "meta_id" TEXT NOT NULL,
    "servidor_id" TEXT NOT NULL,
    "tipo_evidencia" TEXT NOT NULL,
    "caminho_arquivo" TEXT,
    "numero_processo_sgd" TEXT,
    "enviado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "evidencia_entrega_meta_id_fkey" FOREIGN KEY ("meta_id") REFERENCES "meta_atividade" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "evidencia_entrega_servidor_id_fkey" FOREIGN KEY ("servidor_id") REFERENCES "servidor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "justificativa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "meta_id" TEXT NOT NULL,
    "chefia_deliberante_id" TEXT,
    "motivo_texto" TEXT NOT NULL,
    "anexo_comprobatorio" TEXT,
    "status_deliberacao" TEXT NOT NULL DEFAULT 'PENDENTE',
    "parecer_chefia" TEXT,
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliberado_em" DATETIME,
    CONSTRAINT "justificativa_meta_id_fkey" FOREIGN KEY ("meta_id") REFERENCES "meta_atividade" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "justificativa_chefia_deliberante_id_fkey" FOREIGN KEY ("chefia_deliberante_id") REFERENCES "servidor" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "avaliacao_mensal" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plano_id" TEXT NOT NULL,
    "servidor_id" TEXT NOT NULL,
    "chefia_avaliadora_id" TEXT NOT NULL,
    "ano_competencia" INTEGER NOT NULL,
    "mes_competencia" INTEGER NOT NULL,
    "nota_geral" REAL,
    "parecer_qualitativo" TEXT,
    "horas_nao_acolhidas" REAL NOT NULL DEFAULT 0,
    "divisor_jornada" INTEGER NOT NULL DEFAULT 8,
    "faltas_apuradas" REAL NOT NULL DEFAULT 0,
    "status_competencia" TEXT NOT NULL DEFAULT 'ABERTA',
    "fechada_em" DATETIME,
    "hash_integridade" TEXT,
    CONSTRAINT "avaliacao_mensal_plano_id_fkey" FOREIGN KEY ("plano_id") REFERENCES "plano_trabalho" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "avaliacao_mensal_servidor_id_fkey" FOREIGN KEY ("servidor_id") REFERENCES "servidor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "avaliacao_mensal_chefia_avaliadora_id_fkey" FOREIGN KEY ("chefia_avaliadora_id") REFERENCES "servidor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "usuario_id" TEXT,
    "entidade_afetada" TEXT NOT NULL,
    "id_registro" TEXT,
    "acao" TEXT NOT NULL,
    "payload_json" TEXT,
    "ip_origem" TEXT,
    "ocorrido_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_log_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "servidor" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "unidade_lotacao_sigla_key" ON "unidade_lotacao"("sigla");

-- CreateIndex
CREATE UNIQUE INDEX "servidor_email_key" ON "servidor"("email");

-- CreateIndex
CREATE UNIQUE INDEX "servidor_cpf_key" ON "servidor"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "servidor_matricula_key" ON "servidor"("matricula");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_token_token_key" ON "password_reset_token"("token");

-- CreateIndex
CREATE UNIQUE INDEX "parametro_complexidade_faixa_nome_key" ON "parametro_complexidade"("faixa_nome");

-- CreateIndex
CREATE UNIQUE INDEX "plano_trabalho_servidor_id_ano_competencia_mes_competencia_versao_key" ON "plano_trabalho"("servidor_id", "ano_competencia", "mes_competencia", "versao");

-- CreateIndex
CREATE UNIQUE INDEX "justificativa_meta_id_key" ON "justificativa"("meta_id");

-- CreateIndex
CREATE UNIQUE INDEX "avaliacao_mensal_plano_id_key" ON "avaliacao_mensal"("plano_id");

-- CreateIndex
CREATE UNIQUE INDEX "avaliacao_mensal_servidor_id_ano_competencia_mes_competencia_key" ON "avaliacao_mensal"("servidor_id", "ano_competencia", "mes_competencia");
