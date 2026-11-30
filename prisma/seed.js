import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const IDS = {
  unidadeAti: "11111111-1111-4111-8111-111111111111",
  paramBaixa: "22222222-2222-4222-8222-222222222201",
  paramMedia: "22222222-2222-4222-8222-222222222202",
  paramAlta: "22222222-2222-4222-8222-222222222203",
  chefia: "33333333-3333-4333-8333-333333333301",
  servidor: "33333333-3333-4333-8333-333333333302",
  plano: "44444444-4444-4444-8444-444444444401",
  meta: "55555555-5555-4555-8555-555555555501",
};

async function main() {
  const unidade = await prisma.unidadeLotacao.upsert({
    where: { id: IDS.unidadeAti },
    update: {
      sigla: "ATI-TO",
      nomeOrgao: "Agência de Tecnologia da Informação do Estado do Tocantins",
      limiteTeletrabPct: 20.0,
    },
    create: {
      id: IDS.unidadeAti,
      sigla: "ATI-TO",
      nomeOrgao: "Agência de Tecnologia da Informação do Estado do Tocantins",
      limiteTeletrabPct: 20.0,
    },
  });

  const parametros = [
    {
      id: IDS.paramBaixa,
      faixaNome: "BAIXA",
      criterioParametro: "Atividades rotineiras de suporte, revisão simples ou documentação básica.",
      horasMin: 1,
      horasMax: 8,
    },
    {
      id: IDS.paramMedia,
      faixaNome: "MEDIA",
      criterioParametro: "Desenvolvimento de módulos, APIs, integrações ou análises técnicas de média complexidade.",
      horasMin: 9,
      horasMax: 24,
    },
    {
      id: IDS.paramAlta,
      faixaNome: "ALTA",
      criterioParametro: "Arquitetura de sistemas críticos, segurança da informação ou entregas estratégicas de alta criticidade.",
      horasMin: 25,
      horasMax: 80,
    },
  ];

  for (const param of parametros) {
    await prisma.parametroComplexidade.upsert({
      where: { id: param.id },
      update: {
        faixaNome: param.faixaNome,
        criterioParametro: param.criterioParametro,
        horasMin: param.horasMin,
        horasMax: param.horasMax,
        ativo: true,
      },
      create: param,
    });
  }

  const senhaHash = await bcrypt.hash("Senha@123", 10);

  const chefia = await prisma.servidor.upsert({
    where: { id: IDS.chefia },
    update: {
      email: "chefia@ati.to.gov.br",
      senhaHash,
      cpf: "11111111111",
      matricula: "ATI-0001",
      nomeCompleto: "Chefia Imediata ATI-TO (Teste)",
      cargoFuncao: "Gerente de Sistemas",
      perfilRbac: "CHEFIA_IMEDIATA",
      emTeletrabalho: false,
      unidadeId: unidade.id,
    },
    create: {
      id: IDS.chefia,
      email: "chefia@ati.to.gov.br",
      senhaHash,
      cpf: "11111111111",
      matricula: "ATI-0001",
      nomeCompleto: "Chefia Imediata ATI-TO (Teste)",
      cargoFuncao: "Gerente de Sistemas",
      perfilRbac: "CHEFIA_IMEDIATA",
      emTeletrabalho: false,
      unidadeId: unidade.id,
    },
  });

  const servidor = await prisma.servidor.upsert({
    where: { id: IDS.servidor },
    update: {
      email: "servidor@ati.to.gov.br",
      senhaHash,
      cpf: "22222222222",
      matricula: "ATI-0002",
      nomeCompleto: "Servidor Teletrabalho ATI-TO (Teste)",
      cargoFuncao: "Analista de Tecnologia da Informação",
      perfilRbac: "SERVIDOR",
      emTeletrabalho: true,
      unidadeId: unidade.id,
      chefiaImediataId: chefia.id,
    },
    create: {
      id: IDS.servidor,
      email: "servidor@ati.to.gov.br",
      senhaHash,
      cpf: "22222222222",
      matricula: "ATI-0002",
      nomeCompleto: "Servidor Teletrabalho ATI-TO (Teste)",
      cargoFuncao: "Analista de Tecnologia da Informação",
      perfilRbac: "SERVIDOR",
      emTeletrabalho: true,
      unidadeId: unidade.id,
      chefiaImediataId: chefia.id,
    },
  });

  const agora = new Date();

  const plano = await prisma.planoTrabalho.upsert({
    where: { id: IDS.plano },
    update: {
      servidorId: servidor.id,
      chefiaId: chefia.id,
      anoCompetencia: 2026,
      mesCompetencia: 10,
      versao: 1,
      modalidade: "INTEGRAL",
      horasPresenciais: 0,
      horasTeletrabalho: 160,
      status: "ATIVO",
      aceiteServidorEm: agora,
      aceiteChefiaEm: agora,
    },
    create: {
      id: IDS.plano,
      servidorId: servidor.id,
      chefiaId: chefia.id,
      anoCompetencia: 2026,
      mesCompetencia: 10,
      versao: 1,
      modalidade: "INTEGRAL",
      horasPresenciais: 0,
      horasTeletrabalho: 160,
      status: "ATIVO",
      aceiteServidorEm: agora,
      aceiteChefiaEm: agora,
    },
  });

  await prisma.metaAtividade.upsert({
    where: { id: IDS.meta },
    update: {
      planoId: plano.id,
      parametroComplexidadeId: IDS.paramMedia,
      tituloMeta: "Implementar endpoints REST de autenticação JWT",
      descricaoEntrega: "API Node.js/Express com cadastro, login e recuperação de senha documentada.",
      horasEstimadas: 16,
      dataPrazo: new Date("2026-10-25T23:59:59.000Z"),
      statusExecucao: "EM_ANDAMENTO",
    },
    create: {
      id: IDS.meta,
      planoId: plano.id,
      parametroComplexidadeId: IDS.paramMedia,
      tituloMeta: "Implementar endpoints REST de autenticação JWT",
      descricaoEntrega: "API Node.js/Express com cadastro, login e recuperação de senha documentada.",
      horasEstimadas: 16,
      dataPrazo: new Date("2026-10-25T23:59:59.000Z"),
      statusExecucao: "EM_ANDAMENTO",
    },
  });

  console.log("Seed executado com sucesso!");
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
