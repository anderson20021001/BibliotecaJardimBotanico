import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, Users, Library, TrendingUp } from 'lucide-react';
import axios from 'axios';
import BookCard from '../../components/common/BookCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';

interface Book {
  id: number;
  titulo: string;
  autor: string;
  categoria_nome: string;
  categoria_cor: string;
  imagem_capa?: string;
  ano_publicacao?: number;
  disponivel: number;
  quantidade: number;
  localizacao?: string;
}

interface Category {
  id: number;
  nome: string;
  cor: string;
  total_livros: number;
}

const Home: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, [selectedCategory]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [booksResponse, categoriesResponse] = await Promise.all([
        axios.get(`http://localhost:3001/api/books?limit=8${selectedCategory ? `&categoria=${selectedCategory}` : ''}`),
        axios.get('http://localhost:3001/api/categories')
      ]);

      setBooks(booksResponse.data.livros);
      setCategories(categoriesResponse.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalBooks = categories.reduce((total, cat) => total + cat.total_livros, 0);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                Biblioteca Digital
                <span className="block text-yellow-400">IBJB</span>
              </h1>
              <p className="text-xl md:text-2xl text-blue-100 max-w-3xl mx-auto leading-relaxed">
                Explore nosso acervo de livros cristãos, teológicos e devocionais. 
                Uma biblioteca moderna a serviço da comunidade.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                to="/buscar"
                className="flex items-center space-x-2 bg-yellow-500 text-blue-900 px-8 py-4 rounded-lg hover:bg-yellow-400 transition-all duration-300 font-semibold text-lg shadow-lg transform hover:scale-105"
              >
                <Search className="h-5 w-5" />
                <span>Explorar Acervo</span>
              </Link>
              <div className="flex items-center space-x-6 text-blue-100">
                <div className="flex items-center space-x-2">
                  <BookOpen className="h-5 w-5" />
                  <span className="font-medium">{totalBooks} livros</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Library className="h-5 w-5" />
                  <span className="font-medium">{categories.length} categorias</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Estatísticas */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <BookOpen className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="text-3xl font-bold text-gray-900">{totalBooks}</h3>
              <p className="text-gray-600">Livros Catalogados</p>
            </div>
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <Library className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-3xl font-bold text-gray-900">{categories.length}</h3>
              <p className="text-gray-600">Categorias</p>
            </div>
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto">
                <TrendingUp className="h-8 w-8 text-yellow-600" />
              </div>
              <h3 className="text-3xl font-bold text-gray-900">100%</h3>
              <p className="text-gray-600">Digital</p>
            </div>
            <div className="text-center space-y-3">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                <Users className="h-8 w-8 text-purple-600" />
              </div>
              <h3 className="text-3xl font-bold text-gray-900">24/7</h3>
              <p className="text-gray-600">Acesso Online</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categorias */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              Explore por Categoria
            </h2>
            <p className="text-xl text-gray-600">
              Encontre livros organizados por temas e áreas de interesse
            </p>
          </div>

          <div className="flex flex-wrap gap-3 justify-center mb-8">
            <button
              onClick={() => setSelectedCategory('')}
              className={`px-6 py-3 rounded-full font-medium transition-all duration-200 ${
                !selectedCategory
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300'
              }`}
            >
              Todas as Categorias
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.nome)}
                className={`px-6 py-3 rounded-full font-medium transition-all duration-200 flex items-center space-x-2 ${
                  selectedCategory === category.nome
                    ? 'text-white shadow-lg transform scale-105'
                    : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-300 hover:scale-105'
                }`}
                style={{
                  backgroundColor: selectedCategory === category.nome ? category.cor : undefined,
                }}
              >
                <span>{category.nome}</span>
                <span className="text-xs bg-black bg-opacity-20 px-2 py-1 rounded-full">
                  {category.total_livros}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Livros em Destaque */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
              {selectedCategory ? `Livros de ${selectedCategory}` : 'Livros em Destaque'}
            </h2>
            <p className="text-xl text-gray-600">
              {selectedCategory 
                ? `Descubra nossa seleção de livros na categoria ${selectedCategory}`
                : 'Descubra nossa seleção especial de livros'
              }
            </p>
          </div>

          {loading ? (
            <LoadingSpinner message="Carregando livros..." />
          ) : books.length > 0 ? (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                {books.map((book) => (
                  <BookCard key={book.id} {...book} />
                ))}
              </div>
              
              <div className="text-center">
                <Link
                  to={`/buscar${selectedCategory ? `?categoria=${selectedCategory}` : ''}`}
                  className="inline-flex items-center space-x-2 bg-blue-600 text-white px-8 py-4 rounded-lg hover:bg-blue-700 transition-all duration-300 font-semibold text-lg shadow-lg transform hover:scale-105"
                >
                  <Search className="h-5 w-5" />
                  <span>Ver Mais Livros</span>
                </Link>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-600 mb-2">
                Nenhum livro encontrado
              </h3>
              <p className="text-gray-500">
                {selectedCategory 
                  ? `Não há livros disponíveis na categoria "${selectedCategory}" no momento.`
                  : 'Nosso acervo está sendo atualizado. Volte em breve!'
                }
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;