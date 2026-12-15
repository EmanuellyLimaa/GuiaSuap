
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login as auth_login, logout, get_user_model
from django.contrib import messages
from django.contrib.auth.decorators import login_required, user_passes_test
from django.views.decorators.http import require_POST
from django.http import JsonResponse
from django.db.models import Exists, OuterRef
from django.core.paginator import Paginator

from .forms import CadastroForm, TutorialForm
from .models import Tutorial, Comentario, Curtida


Usuario = get_user_model()


# Página inicial
def inicio(request):
    return render(request, 'inicio.html')


# Cadastro dos alunos
def cadastro(request):
    if request.method == 'POST':
        form = CadastroForm(request.POST, request.FILES)

        if form.is_valid():
            form.save()
            messages.success(
                request,
                'Cadastro realizado! Faça login para continuar.'
            )
            return redirect('login')
    else:
        form = CadastroForm()

    return render(request, 'cadastro.html', {'form': form})


# Login dos alunos
def login(request):
    if request.method == 'POST':
        email = request.POST.get('email', '').strip().lower()
        senha = request.POST.get('senha', '')

        usuario = authenticate(
            request,
            username=email,
            password=senha
        )

        if usuario is not None and usuario.is_active:
            if usuario.is_staff:
                messages.error(
                    request,
                    'Utilize o acesso administrativo.'
                )
                return redirect('login_administrador')

            auth_login(request, usuario)
            return redirect('tutoriais')

        messages.error(request, 'E-mail ou senha incorretos.')

    return render(request, 'login.html')


# Login administrativo
def login_administrador(request):
    if request.method == 'POST':
        email = request.POST.get('email', '').strip()
        senha = request.POST.get('senha', '')

        usuarios = Usuario.objects.filter(
            email__iexact=email,
            is_staff=True,
            is_active=True
        )

        usuario = None

        for candidato in usuarios:
            usuario = authenticate(
                request,
                username=candidato.username,
                password=senha
            )

            if usuario is not None:
                break

        if usuario is not None and usuario.is_staff:
            auth_login(request, usuario)
            return redirect('gerenciar_tutoriais')

        messages.error(
            request,
            'Acesso administrativo negado. '
            'Verifique seu e-mail e sua senha.'
        )

    return render(request, 'login_administrador.html')


# Sair da conta
@login_required
def logout_usuarios(request):
    if request.method == 'POST':
        logout(request)
        return redirect('login')

    return redirect('tutoriais')


# Verifica se o usuário é administrador
def administrador_ativo(user):
    return user.is_authenticated and user.is_staff and user.is_active


somente_administrador = user_passes_test(
    administrador_ativo,
    login_url='login_administrador'
)


# Listar todos os tutoriais no painel administrativo
@somente_administrador
def gerenciar_tutoriais(request):
    tutoriais = Tutorial.objects.all()

    return render(
        request,
        'gerenciar_tutoriais.html',
        {'tutoriais': tutoriais}
    )


# Cadastrar um tutorial com arquivo de vídeo
@somente_administrador
def criar_tutoriais(request):
    if request.method == 'POST':
        form = TutorialForm(request.POST, request.FILES)

        if form.is_valid():
            form.save()
            messages.success(
                request,
                'Tutorial cadastrado com sucesso!'
            )
            return redirect('gerenciar_tutoriais')
    else:
        form = TutorialForm()

    return render(
        request,
        'form_tutoriais.html',
        {
            'form': form,
            'titulo_pagina': 'Cadastrar tutorial',
        }
    )


# Editar um tutorial existente
@somente_administrador
def editar_tutorial(request, pk):
    tutorial = get_object_or_404(Tutorial, pk=pk)

    if request.method == 'POST':
        form = TutorialForm(
            request.POST,
            request.FILES,
            instance=tutorial
        )

        if form.is_valid():
            form.save()
            messages.success(
                request,
                'Tutorial atualizado com sucesso!'
            )
            return redirect('gerenciar_tutoriais')
    else:
        form = TutorialForm(instance=tutorial)

    return render(
        request,
        'form_tutoriais.html',
        {
            'form': form,
            'titulo_pagina': 'Editar tutorial',
        }
    )


# Excluir um tutorial
@somente_administrador
def excluir_tutorial(request, pk):
    tutorial = get_object_or_404(Tutorial, pk=pk)

    if request.method == 'POST':
        tutorial.delete()
        messages.success(
            request,
            'Tutorial excluído com sucesso!'
        )
        return redirect('gerenciar_tutoriais')

    return render(
        request,
        'confirmar_exclusao.html',
        {'tutorial': tutorial}
    )


# Página de tutoriais para os alunos
@login_required
def tutoriais(request):
    if request.user.is_staff:
        return redirect('gerenciar_tutoriais')

    return render(request, 'tutoriais.html')


# Página base, caso seja utilizada em outras partes do projeto
def base(request):
    return render(request, 'base.html')


# Verifica se a conta é de um aluno
def aluno_ativo(user):
    return user.is_authenticated and user.is_active and not user.is_staff


# Cadastrar comentário
@login_required
@require_POST
def adicionar_comentario(request):
    if not aluno_ativo(request.user):
        return JsonResponse(
            {'erro': 'Apenas alunos podem comentar.'},
            status=403
        )

    tutorial_id = request.POST.get('tutorial_id')
    texto = request.POST.get('texto', '').strip()

    if not texto:
        return JsonResponse(
            {'erro': 'Digite um comentário.'},
            status=400
        )

    tutorial = get_object_or_404(
        Tutorial,
        id=tutorial_id,
        publicado=True
    )

    comentario = Comentario.objects.create(
        usuario=request.user,
        tutorial=tutorial,
        texto=texto
    )

    return JsonResponse({
        'sucesso': True,
        'id': comentario.id,
        'nome': request.user.nome_completo,
        'texto': comentario.texto,
        'data': comentario.criado_em.strftime('%d/%m/%Y %H:%M'),
        'total': tutorial.comentarios.count()
    })


# Editar comentário
@login_required
@require_POST
def editar_comentario(request):
    if not aluno_ativo(request.user):
        return JsonResponse(
            {'erro': 'Acesso não permitido.'},
            status=403
        )

    comentario_id = request.POST.get('comentario_id')
    texto = request.POST.get('texto', '').strip()

    if not texto:
        return JsonResponse(
            {'erro': 'O comentário não pode ficar vazio.'},
            status=400
        )

    comentario = get_object_or_404(
        Comentario,
        id=comentario_id,
        usuario=request.user
    )

    comentario.texto = texto
    comentario.save()

    return JsonResponse({
        'sucesso': True,
        'texto': comentario.texto
    })


# Excluir comentário
@login_required
@require_POST
def excluir_comentario(request):
    if not aluno_ativo(request.user):
        return JsonResponse(
            {'erro': 'Acesso não permitido.'},
            status=403
        )

    comentario_id = request.POST.get('comentario_id')

    comentario = get_object_or_404(
        Comentario,
        id=comentario_id,
        usuario=request.user
    )

    tutorial = comentario.tutorial
    comentario.delete()

    return JsonResponse({
        'sucesso': True,
        'total': tutorial.comentarios.count()
    })


# Curtir ou descurtir tutorial
@login_required
@require_POST
def alternar_curtida(request):
    if not aluno_ativo(request.user):
        return JsonResponse(
            {'erro': 'Apenas alunos podem curtir.'},
            status=403
        )

    tutorial_id = request.POST.get('tutorial_id')

    tutorial = get_object_or_404(
        Tutorial,
        id=tutorial_id,
        publicado=True
    )

    curtida, criada = Curtida.objects.get_or_create(
        usuario=request.user,
        tutorial=tutorial
    )

    if not criada:
        curtida.delete()
        curtiu = False
    else:
        curtiu = True

    return JsonResponse({
        'sucesso': True,
        'curtiu': curtiu,
        'total': tutorial.curtidas.count()
    })


# Carregar tutoriais por AJAX com paginação
@login_required
def ajax_tutoriais(request):
    if request.user.is_staff:
        return redirect('gerenciar_tutoriais')

    tutoriais_publicados = Tutorial.objects.filter(
        publicado=True
    ).annotate(
        usuario_curtiu=Exists(
            Curtida.objects.filter(
                tutorial=OuterRef('pk'),
                usuario=request.user
            )
        )
    )

    # Organizar os tutoriais em páginas de seis itens
    paginator = Paginator(tutoriais_publicados, 6)

    numero_da_pagina = request.GET.get('p')

    tutoriais_paginados = paginator.get_page(numero_da_pagina)

    return render(
        request,
        'partials/_lista_tutoriais.html',
        {'tutoriais': tutoriais_paginados}
    )

def sobre(request):
    return render(request, 'sobre.html')


# Cadastro dos administradores
def cadastro_administrador(request):
    if request.method == 'POST':
        form = CadastroForm(request.POST, request.FILES)

        if form.is_valid():
            usuario = form.save(commit=False)
            usuario.is_staff = True
            usuario.is_active = True
            usuario.save()

            messages.success(
                request,
                'Cadastro administrativo realizado! Faça login para continuar.'
            )
            return redirect('login_administrador')
    else:
        form = CadastroForm()

    return render(
        request,
        'cadastro_administrador.html',
        {'form': form}
    )